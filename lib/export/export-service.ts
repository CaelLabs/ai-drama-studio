import {
  AssetKind,
  ExportStatus,
  ProjectStatus,
  Prisma,
} from "@prisma/client";

import { db } from "@/lib/db";
import { ffmpegService } from "@/lib/export/ffmpeg-service";
import { getProjectExportData } from "@/lib/repositories/project-repository";
import { assertExportTransition } from "@/lib/tasks/status-machine";

function toJson(value: unknown) {
  return value as Prisma.InputJsonValue;
}

export async function exportProjectTimeline(projectId: string) {
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: {
      shots: {
        orderBy: { order: "asc" },
        include: {
          videoAssets: {
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });

  if (!project) {
    throw new Error("Project not found.");
  }

  const sourceAssets = project.shots
    .map((shot) => shot.videoAssets[0])
    .filter(Boolean);

  const exportJob = await db.exportJob.create({
    data: {
      projectId,
      status: ExportStatus.DRAFT,
    },
  });

  if (sourceAssets.length === 0) {
    assertExportTransition(ExportStatus.DRAFT, ExportStatus.FAILED);

    await db.exportJob.update({
      where: { id: exportJob.id },
      data: {
        status: ExportStatus.FAILED,
        errorMessage:
          "No successful shot videos are available for export. Generate at least one clip first.",
        completedAt: new Date(),
        log: toJson({
          reason: "no_video_assets",
        }),
      },
    });

    throw new Error(
      "No successful shot videos are available for export. Generate at least one clip first.",
    );
  }

  assertExportTransition(ExportStatus.DRAFT, ExportStatus.QUEUED);

  await db.exportJob.update({
    where: { id: exportJob.id },
    data: {
      status: ExportStatus.QUEUED,
    },
  });

  assertExportTransition(ExportStatus.QUEUED, ExportStatus.PROCESSING);

  await db.exportJob.update({
    where: { id: exportJob.id },
    data: {
      status: ExportStatus.PROCESSING,
      startedAt: new Date(),
    },
  });

  try {
    const result = await ffmpegService.concat({
      projectId,
      sourcePublicUrls: sourceAssets.map((asset) => asset.publicUrl),
      outputFileName: `export-${project.slug}.mp4`,
    });

    assertExportTransition(ExportStatus.PROCESSING, ExportStatus.SUCCESS);

    await db.$transaction(async (tx) => {
      await tx.exportJob.update({
        where: { id: exportJob.id },
        data: {
          status: ExportStatus.SUCCESS,
          outputPath: result.storagePath,
          publicUrl: result.publicUrl,
          mimeType: result.mimeType,
          completedAt: new Date(),
          errorMessage: null,
          log: toJson(result.log),
        },
      });

      await tx.project.update({
        where: { id: projectId },
        data: {
          status: ProjectStatus.EXPORTED,
        },
      });

      await tx.videoAsset.create({
        data: {
          projectId,
          exportJobId: exportJob.id,
          kind: AssetKind.EXPORT_VIDEO,
          storagePath: result.storagePath,
          publicUrl: result.publicUrl,
          mimeType: result.mimeType,
          metadata: toJson({
            mode: result.mode,
            sourceCount: sourceAssets.length,
          }),
        },
      });
    });
  } catch (error) {
    assertExportTransition(ExportStatus.PROCESSING, ExportStatus.FAILED);

    await db.exportJob.update({
      where: { id: exportJob.id },
      data: {
        status: ExportStatus.FAILED,
        errorMessage:
          error instanceof Error ? error.message : "Export failed unexpectedly.",
        completedAt: new Date(),
        log: toJson({
          reason: "export_failed",
          message:
            error instanceof Error ? error.message : "Export failed unexpectedly.",
        }),
      },
    });

    throw error;
  }

  return getProjectExportData(projectId);
}
