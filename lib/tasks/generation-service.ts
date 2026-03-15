import {
  Prisma,
  ProjectStatus,
  TaskStatus,
} from "@prisma/client";

import {
  CHARACTER_CONSISTENCY_WARNING,
  NO_CHARACTER_WARNING,
} from "@/lib/constants";
import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { parseScript } from "@/lib/script-parser";
import {
  ensureDefaultPromptTemplate,
  getProjectPromptTemplate,
  getProjectRecord,
  getShotRecord,
  providerValueToEnum,
} from "@/lib/repositories/project-repository";
import { assertTaskTransition } from "@/lib/tasks/status-machine";

import type { ParsedShot } from "@/lib/script-parser/types";

type PromptCharacterContext = {
  id: string;
  name: string;
  bio: string | null;
  profileSummary: string | null;
  visualDescription: string | null;
  referenceImages: Array<{ id: string }>;
};

type CharacterPromptBundle = {
  warnings: string[];
  characterProfiles: string;
  consistencyNotes: string;
  referenceImageCount: number;
};

function toJson(value: unknown) {
  return value as Prisma.InputJsonValue;
}

function buildCharacterPromptBundle(
  characters: PromptCharacterContext[],
): CharacterPromptBundle {
  const warnings: string[] = [];

  if (characters.length === 0) {
    warnings.push(NO_CHARACTER_WARNING);
  }

  if (
    characters.length > 0 &&
    characters.some((character) => character.referenceImages.length === 0)
  ) {
    warnings.push(CHARACTER_CONSISTENCY_WARNING);
  }

  const characterProfiles =
    characters.length === 0
      ? "No bound character profiles."
      : characters
          .map((character) => {
            const summary =
              character.profileSummary ||
              character.bio ||
              character.visualDescription ||
              "No profile summary.";

            return `${character.name}: ${summary}`;
          })
          .join(" ");

  return {
    warnings,
    characterProfiles,
    consistencyNotes:
      warnings.length > 0
        ? warnings.join(" ")
        : "Reference images and character profiles are available for continuity.",
    referenceImageCount: characters.reduce(
      (sum, character) => sum + character.referenceImages.length,
      0,
    ),
  };
}

function renderPrompt(
  template: { positiveTemplate: string; negativeTemplate: string },
  shot: ParsedShot,
  characterBundle: CharacterPromptBundle,
) {
  const replaceMap: Record<string, string> = {
    title: shot.title,
    roleSummary: shot.roleSummary,
    environmentSummary: shot.environmentSummary,
    cameraInstruction: shot.cameraInstruction,
    motionInstruction: shot.motionInstruction,
    promptText: shot.promptText,
    characterProfiles: characterBundle.characterProfiles,
    consistencyNotes: characterBundle.consistencyNotes,
  };

  const positive = Object.entries(replaceMap).reduce(
    (content, [key, value]) => content.replaceAll(`{{${key}}}`, value ?? ""),
    template.positiveTemplate,
  );

  return {
    positive,
    negative: shot.negativePrompt || template.negativeTemplate,
  };
}

function buildInputSnapshot(
  shot: ParsedShot,
  prompt: { positive: string; negative: string },
  characters: PromptCharacterContext[],
  characterBundle: CharacterPromptBundle,
) {
  return {
    title: shot.title,
    durationSec: shot.durationSec,
    roleSummary: shot.roleSummary,
    environmentSummary: shot.environmentSummary,
    cameraInstruction: shot.cameraInstruction,
    motionInstruction: shot.motionInstruction,
    negativePrompt: prompt.negative,
    prompt: prompt.positive,
    characterNames: shot.characterNames,
    characterBindings: characters.map((character) => ({
      id: character.id,
      name: character.name,
      profileSummary:
        character.profileSummary ||
        character.bio ||
        character.visualDescription ||
        null,
      referenceImageCount: character.referenceImages.length,
    })),
    consistencyWarnings: characterBundle.warnings,
    referenceImageCount: characterBundle.referenceImageCount,
  };
}

function createParsedShotFromRecord(
  shot: NonNullable<Awaited<ReturnType<typeof getShotRecord>>>,
): ParsedShot {
  return {
    order: shot.order,
    sceneOrder: shot.scene.order,
    title: shot.title,
    durationSec: shot.durationSec as 10 | 15,
    roleSummary: shot.roleSummary,
    environmentSummary: shot.environmentSummary,
    cameraInstruction: shot.cameraInstruction,
    motionInstruction: shot.motionInstruction,
    negativePrompt: shot.negativePrompt,
    promptText: shot.promptText,
    characterNames: shot.shotCharacters.map((relation) => relation.character.name),
    sourceExcerpt: shot.sourceExcerpt,
  };
}

export async function parseProjectScript(projectId: string, story: string) {
  const project = await getProjectRecord(projectId);

  if (!project) {
    throw new Error("Project not found.");
  }

  const cleanedStory = story.trim();
  if (!cleanedStory) {
    throw new Error("Story text is required before parsing.");
  }

  const template = await ensureDefaultPromptTemplate(project.userId);
  const parsed = parseScript({
    story: cleanedStory,
    characters: project.characters.map((character) => ({
      name: character.name,
      bio: character.bio,
      profileSummary: character.profileSummary,
      visualDescription: character.visualDescription,
    })),
  });

  if (parsed.scenes.length === 0) {
    throw new Error("Script parser did not produce any scenes or shots.");
  }

  const providerEnum = providerValueToEnum(env.DEFAULT_PROVIDER);
  const warnings =
    project.characters.length === 0 ||
    project.characters.every((character) => character.referenceImages.length === 0)
      ? [
          "No character reference images are available. Parsing can continue, but character consistency may be weaker.",
        ]
      : [];

  await db.$transaction(async (tx) => {
    await tx.videoAsset.deleteMany({ where: { projectId } });
    await tx.generationTask.deleteMany({ where: { projectId } });
    await tx.shotCharacter.deleteMany({ where: { shot: { projectId } } });
    await tx.shot.deleteMany({ where: { projectId } });
    await tx.scene.deleteMany({ where: { projectId } });
    await tx.exportJob.deleteMany({ where: { projectId } });

    await tx.project.update({
      where: { id: projectId },
      data: {
        storyText: cleanedStory,
        totalDurationSec: parsed.estimatedDurationSec || 120,
        status: ProjectStatus.ACTIVE,
      },
    });

    for (const scene of parsed.scenes) {
      const createdScene = await tx.scene.create({
        data: {
          projectId,
          order: scene.order,
          title: scene.title,
          summary: scene.summary,
          environmentSummary: scene.environmentSummary,
          sourceExcerpt: scene.sourceExcerpt,
        },
      });

      for (const shot of scene.shots) {
        const matchedCharacters = project.characters.filter((character) =>
          shot.characterNames.includes(character.name),
        );
        const characterBundle = buildCharacterPromptBundle(matchedCharacters);
        const renderedPrompt = renderPrompt(template, shot, characterBundle);

        const createdShot = await tx.shot.create({
          data: {
            projectId,
            sceneId: createdScene.id,
            order: shot.order,
            title: shot.title,
            durationSec: shot.durationSec,
            roleSummary: shot.roleSummary,
            environmentSummary: shot.environmentSummary,
            cameraInstruction: shot.cameraInstruction,
            motionInstruction: shot.motionInstruction,
            negativePrompt: renderedPrompt.negative,
            promptText: renderedPrompt.positive,
            sourceExcerpt: shot.sourceExcerpt,
            status: TaskStatus.DRAFT,
          },
        });

        if (matchedCharacters.length > 0) {
          await tx.shotCharacter.createMany({
            data: matchedCharacters.map((character, index) => ({
              shotId: createdShot.id,
              characterId: character.id,
              order: index,
            })),
          });
        }

        const createdTask = await tx.generationTask.create({
          data: {
            projectId,
            shotId: createdShot.id,
            provider: providerEnum,
            status: TaskStatus.DRAFT,
            attempts: 0,
            inputSnapshot: toJson(
              buildInputSnapshot(
                shot,
                renderedPrompt,
                matchedCharacters,
                characterBundle,
              ),
            ),
          },
        });

        assertTaskTransition(TaskStatus.DRAFT, TaskStatus.QUEUED);

        await tx.generationTask.update({
          where: { id: createdTask.id },
          data: {
            status: TaskStatus.QUEUED,
            queuedAt: new Date(),
          },
        });

        await tx.shot.update({
          where: { id: createdShot.id },
          data: {
            status: TaskStatus.QUEUED,
          },
        });
      }
    }
  });

  return {
    sceneCount: parsed.scenes.length,
    shotCount: parsed.scenes.flatMap((scene) => scene.shots).length,
    warnings,
  };
}

export async function retryShotGeneration(projectId: string, shotId: string) {
  const shot = await getShotRecord(shotId);

  if (!shot || shot.projectId !== projectId) {
    throw new Error("Shot not found.");
  }

  const template = await getProjectPromptTemplate(projectId);
  const matchedCharacters = shot.shotCharacters.map((relation) => ({
    id: relation.character.id,
    name: relation.character.name,
    bio: relation.character.bio,
    profileSummary: relation.character.profileSummary,
    visualDescription: relation.character.visualDescription,
    referenceImages: relation.character.referenceImages.map((image) => ({
      id: image.id,
    })),
  }));

  const parsedShot = createParsedShotFromRecord(shot);
  const characterBundle = buildCharacterPromptBundle(matchedCharacters);
  const prompt = renderPrompt(template, parsedShot, characterBundle);
  const latestTask = shot.generationTasks[0];
  const provider = latestTask?.provider ?? providerValueToEnum(env.DEFAULT_PROVIDER);

  const task = await db.generationTask.create({
    data: {
      projectId,
      shotId,
      provider,
      status: TaskStatus.DRAFT,
      attempts: 0,
      inputSnapshot: toJson(
        buildInputSnapshot(parsedShot, prompt, matchedCharacters, characterBundle),
      ),
    },
  });

  assertTaskTransition(TaskStatus.DRAFT, TaskStatus.QUEUED);

  await db.generationTask.update({
    where: { id: task.id },
    data: {
      status: TaskStatus.QUEUED,
      queuedAt: new Date(),
    },
  });

  await db.shot.update({
    where: { id: shotId },
    data: {
      status: TaskStatus.QUEUED,
    },
  });

  return {
    taskId: task.id,
    warnings: characterBundle.warnings,
  };
}
