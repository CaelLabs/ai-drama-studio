import { AssetKind, Prisma, TaskStatus } from "@prisma/client";

import { getGenerationProvider } from "@/lib/providers";
import { db } from "@/lib/db";
import {
  getActiveTasksForProject,
  getProjectShotsData,
  providerEnumToValue,
} from "@/lib/repositories/project-repository";
import { assertTaskTransition } from "@/lib/tasks/status-machine";
import { safeJsonParse } from "@/lib/utils";

type InputSnapshot = {
  title?: string;
  prompt?: string;
  negativePrompt?: string;
  durationSec?: number;
};

function toJson(value: unknown) {
  return value as Prisma.InputJsonValue;
}

function readProviderMetadata(value: Prisma.JsonValue | null | undefined) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

export async function pollProjectGeneration(projectId: string) {
  const activeTasks = await getActiveTasksForProject(projectId);

  for (const task of activeTasks) {
    const provider = getGenerationProvider(providerEnumToValue(task.provider));
    const snapshot = safeJsonParse<InputSnapshot>(
      JSON.stringify(task.inputSnapshot),
      {},
    );
    const providerMetadata = readProviderMetadata(task.providerMetadata);

    try {
      if (task.status === TaskStatus.QUEUED && !task.externalTaskId) {
        const created = await provider.createGenerationTask({
          projectId,
          shotId: task.shotId,
          title: snapshot.title ?? task.shot.title,
          prompt: snapshot.prompt ?? task.shot.promptText,
          negativePrompt: snapshot.negativePrompt ?? task.shot.negativePrompt,
          durationSec: snapshot.durationSec ?? task.shot.durationSec,
          referenceImages: task.shot.shotCharacters.flatMap((relation) =>
            relation.character.referenceImages.map((image) => ({
              characterName: relation.character.name,
              publicUrl: image.publicUrl,
              visualDescription:
                relation.character.profileSummary ??
                relation.character.visualDescription,
            })),
          ),
        });

        if (created.status !== "queued") {
          assertTaskTransition(TaskStatus.QUEUED, TaskStatus.GENERATING);
        }

        await db.generationTask.update({
          where: { id: task.id },
          data: {
            externalTaskId: created.taskId,
            status:
              created.status === "queued"
                ? TaskStatus.QUEUED
                : TaskStatus.GENERATING,
            providerMetadata: toJson(created.metadata ?? {}),
            startedAt:
              created.status === "generating"
                ? task.startedAt ?? new Date()
                : task.startedAt,
            lastPolledAt: new Date(),
            attempts: { increment: 1 },
            errorMessage: null,
          },
        });

        await db.shot.update({
          where: { id: task.shotId },
          data: {
            status:
              created.status === "queued"
                ? TaskStatus.QUEUED
                : TaskStatus.GENERATING,
          },
        });

        continue;
      }

      const status = await provider.queryTaskStatus(task.externalTaskId ?? task.id, {
        projectId,
        shotId: task.shotId,
        startedAt: task.startedAt,
        durationSec: snapshot.durationSec ?? task.shot.durationSec,
        prompt: snapshot.prompt ?? task.shot.promptText,
        providerMetadata,
      });

      if (status.status === "success") {
        const result = await provider.getResult(task.externalTaskId ?? task.id, {
          projectId,
          shotId: task.shotId,
          startedAt: task.startedAt,
          durationSec: snapshot.durationSec ?? task.shot.durationSec,
          prompt: snapshot.prompt ?? task.shot.promptText,
          providerMetadata: status.metadata ?? providerMetadata,
        });

        assertTaskTransition(TaskStatus.GENERATING, TaskStatus.SUCCESS);

        await db.$transaction(async (tx) => {
          await tx.generationTask.update({
            where: { id: task.id },
            data: {
              status: TaskStatus.SUCCESS,
              completedAt: new Date(),
              lastPolledAt: new Date(),
              providerMetadata: toJson(status.metadata ?? providerMetadata),
              outputSnapshot: toJson(
                result.metadata ?? {
                  publicUrl: result.publicUrl,
                },
              ),
              errorMessage: null,
            },
          });

          await tx.shot.update({
            where: { id: task.shotId },
            data: { status: TaskStatus.SUCCESS },
          });

          await tx.videoAsset.create({
            data: {
              projectId,
              shotId: task.shotId,
              generationTaskId: task.id,
              kind: AssetKind.SHOT_VIDEO,
              storagePath: result.storagePath,
              publicUrl: result.publicUrl,
              mimeType: result.mimeType,
              durationSec: result.durationSec,
              metadata: toJson(result.metadata ?? {}),
            },
          });
        });

        continue;
      }

      if (status.status === "failed") {
        assertTaskTransition(TaskStatus.GENERATING, TaskStatus.FAILED);

        await db.$transaction(async (tx) => {
          await tx.generationTask.update({
            where: { id: task.id },
            data: {
              status: TaskStatus.FAILED,
              errorMessage:
                status.errorMessage ?? "Provider returned failed state.",
              completedAt: new Date(),
              lastPolledAt: new Date(),
              providerMetadata: toJson(status.metadata ?? providerMetadata),
            },
          });

          await tx.shot.update({
            where: { id: task.shotId },
            data: { status: TaskStatus.FAILED },
          });
        });

        continue;
      }

      const nextTaskStatus =
        status.status === "queued" ? TaskStatus.QUEUED : TaskStatus.GENERATING;

      if (task.status !== nextTaskStatus) {
        assertTaskTransition(task.status, nextTaskStatus);
      }

      await db.generationTask.update({
        where: { id: task.id },
        data: {
          status: nextTaskStatus,
          providerMetadata: toJson(status.metadata ?? providerMetadata),
          startedAt:
            nextTaskStatus === TaskStatus.GENERATING
              ? task.startedAt ?? new Date()
              : task.startedAt,
          lastPolledAt: new Date(),
        },
      });

      await db.shot.update({
        where: { id: task.shotId },
        data: {
          status: nextTaskStatus,
        },
      });
    } catch (error) {
      if (task.status !== TaskStatus.FAILED) {
        await db.$transaction(async (tx) => {
          await tx.generationTask.update({
            where: { id: task.id },
            data: {
              status: TaskStatus.FAILED,
              errorMessage:
                error instanceof Error ? error.message : "Unknown provider error.",
              completedAt: new Date(),
              lastPolledAt: new Date(),
            },
          });

          await tx.shot.update({
            where: { id: task.shotId },
            data: { status: TaskStatus.FAILED },
          });
        });
      }
    }
  }

  return getProjectShotsData(projectId);
}
