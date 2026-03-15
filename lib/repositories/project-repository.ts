import {
  Prisma,
  ProjectStatus,
  ProviderKind,
  TaskStatus,
  type ExportJob,
  type PromptTemplate,
} from "@prisma/client";

import {
  CHARACTER_CONSISTENCY_WARNING,
  DEFAULT_PROMPT_TEMPLATE,
  DEFAULT_USER,
  NO_CHARACTER_WARNING,
  type ProviderValue,
} from "@/lib/constants";
import { db } from "@/lib/db";
import { slugify } from "@/lib/utils";

const detailInclude = Prisma.validator<Prisma.ProjectInclude>()({
  characters: {
    orderBy: { createdAt: "asc" },
    include: {
      referenceImages: {
        orderBy: { createdAt: "asc" },
      },
    },
  },
  scenes: {
    orderBy: { order: "asc" },
    include: {
      shots: {
        orderBy: { order: "asc" },
      },
    },
  },
  shots: {
    orderBy: { order: "asc" },
    include: {
      scene: true,
      shotCharacters: {
        orderBy: { order: "asc" },
        include: {
          character: {
            include: {
              referenceImages: {
                orderBy: { createdAt: "asc" },
              },
            },
          },
        },
      },
      generationTasks: {
        orderBy: { createdAt: "desc" },
        include: {
          videoAssets: {
            orderBy: { createdAt: "desc" },
          },
        },
      },
      videoAssets: {
        orderBy: { createdAt: "desc" },
      },
    },
  },
  exportJobs: {
    orderBy: { createdAt: "desc" },
    include: {
      videoAssets: {
        orderBy: { createdAt: "desc" },
      },
    },
  },
});

export type ProjectDetailRecord = Prisma.ProjectGetPayload<{
  include: typeof detailInclude;
}>;

type CharacterRecord = ProjectDetailRecord["characters"][number];
type ShotRecord = ProjectDetailRecord["shots"][number];

function normalizeEnum<T extends string>(value: T) {
  return value.toLowerCase();
}

function toRecord(value: Prisma.JsonValue | null | undefined) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

function buildCharacterWarnings(characters: Array<{ referenceImages: Array<unknown> }>) {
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

  return warnings;
}

function buildProjectWarnings(project: ProjectDetailRecord) {
  const warnings: string[] = [];

  if (project.characters.length === 0) {
    warnings.push(
      "No characters have been added yet. Parsing can continue, but role continuity will be weaker.",
    );
  } else if (
    project.characters.every((character) => character.referenceImages.length === 0)
  ) {
    warnings.push(
      "No character reference images have been uploaded yet. Character consistency may be weaker.",
    );
  }

  return warnings;
}

export async function ensureDefaultUser() {
  return db.user.upsert({
    where: { email: DEFAULT_USER.email },
    update: { name: DEFAULT_USER.name },
    create: DEFAULT_USER,
  });
}

export async function ensureDefaultPromptTemplate(userId: string) {
  return db.promptTemplate.upsert({
    where: { id: DEFAULT_PROMPT_TEMPLATE.id },
    update: {
      userId,
      name: DEFAULT_PROMPT_TEMPLATE.name,
      provider: ProviderKind.MOCK,
      positiveTemplate: DEFAULT_PROMPT_TEMPLATE.positiveTemplate,
      negativeTemplate: DEFAULT_PROMPT_TEMPLATE.negativeTemplate,
      isDefault: true,
    },
    create: {
      id: DEFAULT_PROMPT_TEMPLATE.id,
      userId,
      name: DEFAULT_PROMPT_TEMPLATE.name,
      provider: ProviderKind.MOCK,
      positiveTemplate: DEFAULT_PROMPT_TEMPLATE.positiveTemplate,
      negativeTemplate: DEFAULT_PROMPT_TEMPLATE.negativeTemplate,
      isDefault: true,
    },
  });
}

export function providerValueToEnum(value: ProviderValue) {
  switch (value) {
    case "jimeng":
      return ProviderKind.JIMENG;
    case "seedance":
      return ProviderKind.SEEDANCE;
    case "kling":
      return ProviderKind.KLING;
    default:
      return ProviderKind.MOCK;
  }
}

export function providerEnumToValue(value: ProviderKind): ProviderValue {
  return normalizeEnum(value) as ProviderValue;
}

export async function generateUniqueSlug(title: string) {
  const base = slugify(title) || "project";
  let slug = base;
  let index = 1;

  while (await db.project.findUnique({ where: { slug } })) {
    index += 1;
    slug = `${base}-${index}`;
  }

  return slug;
}

export async function createProject(input: {
  title: string;
  logline?: string;
}) {
  const user = await ensureDefaultUser();
  await ensureDefaultPromptTemplate(user.id);

  return db.project.create({
    data: {
      userId: user.id,
      title: input.title.trim(),
      slug: await generateUniqueSlug(input.title),
      logline: input.logline?.trim() || null,
      status: ProjectStatus.DRAFT,
    },
  });
}

export async function updateProject(
  projectId: string,
  input: {
    title?: string;
    logline?: string | null;
    storyText?: string | null;
  },
) {
  const project = await db.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });

  if (!project) {
    throw new Error("Project not found.");
  }

  if (
    input.title === undefined &&
    input.logline === undefined &&
    input.storyText === undefined
  ) {
    throw new Error("No project fields were provided for update.");
  }

  await db.project.update({
    where: { id: projectId },
    data: {
      title: input.title?.trim(),
      logline:
        input.logline === undefined ? undefined : input.logline?.trim() || null,
      storyText:
        input.storyText === undefined ? undefined : input.storyText?.trim() || null,
    },
  });

  return getProjectPageData(projectId);
}

export async function listProjects() {
  const projects = await db.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: {
          characters: true,
          shots: true,
        },
      },
    },
  });

  return projects.map((project) => ({
    id: project.id,
    title: project.title,
    slug: project.slug,
    logline: project.logline,
    status: normalizeEnum(project.status),
    shotCount: project._count.shots,
    characterCount: project._count.characters,
    totalDurationSec: project.totalDurationSec,
    updatedAt: project.updatedAt.toISOString(),
  }));
}

export async function getProjectRecord(projectId: string) {
  return db.project.findUnique({
    where: { id: projectId },
    include: detailInclude,
  });
}

export async function getProjectBySlug(slug: string) {
  return db.project.findUnique({
    where: { slug },
    include: detailInclude,
  });
}

export async function getShotRecord(shotId: string) {
  return db.shot.findUnique({
    where: { id: shotId },
    include: {
      project: true,
      scene: true,
      shotCharacters: {
        orderBy: { order: "asc" },
        include: {
          character: {
            include: {
              referenceImages: {
                orderBy: { createdAt: "asc" },
              },
            },
          },
        },
      },
      generationTasks: {
        orderBy: { createdAt: "desc" },
        include: {
          videoAssets: {
            orderBy: { createdAt: "desc" },
          },
        },
      },
      videoAssets: {
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

function serializeLatestTask(project: ProjectDetailRecord, shotId: string) {
  const shot = project.shots.find((item) => item.id === shotId);
  const latestTask = shot?.generationTasks[0];

  if (!latestTask) {
    return null;
  }

  const providerMetadata = toRecord(latestTask.providerMetadata);

  return {
    id: latestTask.id,
    provider: providerEnumToValue(latestTask.provider),
    status: normalizeEnum(latestTask.status),
    attempts: latestTask.attempts,
    externalTaskId: latestTask.externalTaskId,
    errorMessage: latestTask.errorMessage,
    progress:
      typeof providerMetadata.progress === "number"
        ? providerMetadata.progress
        : null,
    updatedAt: latestTask.updatedAt.toISOString(),
    startedAt: latestTask.startedAt?.toISOString() ?? null,
    completedAt: latestTask.completedAt?.toISOString() ?? null,
    assetCount: latestTask.videoAssets.length,
  };
}

function serializeCharacter(character: CharacterRecord) {
  return {
    id: character.id,
    name: character.name,
    bio: character.bio,
    profileSummary: character.profileSummary,
    visualDescription: character.visualDescription,
    referenceImages: character.referenceImages.map((image) => ({
      id: image.id,
      label: image.label,
      publicUrl: image.publicUrl,
      mimeType: image.mimeType,
    })),
  };
}

function serializeShot(project: ProjectDetailRecord, shot: ShotRecord) {
  const characters = shot.shotCharacters.map((relation) =>
    serializeCharacter(relation.character),
  );

  return {
    id: shot.id,
    order: shot.order,
    title: shot.title,
    sceneId: shot.sceneId,
    sceneTitle: shot.scene.title,
    durationSec: shot.durationSec,
    roleSummary: shot.roleSummary,
    environmentSummary: shot.environmentSummary,
    cameraInstruction: shot.cameraInstruction,
    motionInstruction: shot.motionInstruction,
    negativePrompt: shot.negativePrompt,
    promptText: shot.promptText,
    sourceExcerpt: shot.sourceExcerpt,
    status: normalizeEnum(shot.status),
    consistencyWarnings: buildCharacterWarnings(characters),
    characters,
    latestTask: serializeLatestTask(project, shot.id),
    assets: shot.videoAssets.map((asset) => ({
      id: asset.id,
      publicUrl: asset.publicUrl,
      mimeType: asset.mimeType,
      durationSec: asset.durationSec,
      createdAt: asset.createdAt.toISOString(),
    })),
  };
}

export function serializeProject(project: ProjectDetailRecord) {
  return {
    id: project.id,
    title: project.title,
    slug: project.slug,
    logline: project.logline,
    storyText: project.storyText,
    status: normalizeEnum(project.status),
    totalDurationSec: project.totalDurationSec,
    updatedAt: project.updatedAt.toISOString(),
    warnings: buildProjectWarnings(project),
    characters: project.characters.map((character) => serializeCharacter(character)),
    scenes: project.scenes.map((scene) => ({
      id: scene.id,
      order: scene.order,
      title: scene.title,
      summary: scene.summary,
      environmentSummary: scene.environmentSummary,
      sourceExcerpt: scene.sourceExcerpt,
      shotCount: scene.shots.length,
    })),
    shots: project.shots.map((shot) => serializeShot(project, shot)),
    exportJobs: project.exportJobs.map((job) => serializeExportJob(job)),
  };
}

export async function getProjectPageData(projectId: string) {
  const project = await getProjectRecord(projectId);
  return project ? serializeProject(project) : null;
}

export async function getProjectShotsData(projectId: string) {
  const project = await getProjectRecord(projectId);

  if (!project) {
    return null;
  }

  return {
    id: project.id,
    title: project.title,
    status: normalizeEnum(project.status),
    totalDurationSec: project.totalDurationSec,
    warnings: buildProjectWarnings(project),
    shots: project.shots.map((shot) => serializeShot(project, shot)),
  };
}

export function serializeExportJob(
  job: ExportJob & { videoAssets?: Array<{ id: string }> },
) {
  return {
    id: job.id,
    status: normalizeEnum(job.status),
    errorMessage: job.errorMessage,
    outputPath: job.outputPath,
    publicUrl: job.publicUrl,
    mimeType: job.mimeType,
    createdAt: job.createdAt.toISOString(),
    completedAt: job.completedAt?.toISOString() ?? null,
    assetCount: job.videoAssets?.length ?? 0,
  };
}

export async function getProjectExportData(projectId: string) {
  const project = await getProjectRecord(projectId);

  if (!project) {
    return null;
  }

  return {
    id: project.id,
    title: project.title,
    warnings: buildProjectWarnings(project),
    shots: project.shots.map((shot) => ({
      id: shot.id,
      order: shot.order,
      title: shot.title,
      durationSec: shot.durationSec,
      status: normalizeEnum(shot.status),
      latestAsset: shot.videoAssets[0]
        ? {
            publicUrl: shot.videoAssets[0].publicUrl,
            mimeType: shot.videoAssets[0].mimeType,
          }
        : null,
    })),
    exportJobs: project.exportJobs.map((job) => serializeExportJob(job)),
  };
}

export async function getPromptTemplateForUser(
  userId: string,
): Promise<PromptTemplate> {
  const template =
    (await db.promptTemplate.findFirst({
      where: { userId, isDefault: true },
    })) ?? (await ensureDefaultPromptTemplate(userId));

  return template;
}

export async function getProjectPromptTemplate(projectId: string) {
  const project = await db.project.findUnique({
    where: { id: projectId },
    select: { userId: true },
  });

  if (!project) {
    throw new Error("Project not found.");
  }

  return getPromptTemplateForUser(project.userId);
}

export async function getActiveTasksForProject(projectId: string) {
  return db.generationTask.findMany({
    where: {
      projectId,
      status: {
        in: [TaskStatus.QUEUED, TaskStatus.GENERATING],
      },
    },
    orderBy: [{ createdAt: "asc" }],
    include: {
      shot: {
        include: {
          shotCharacters: {
            include: {
              character: {
                include: {
                  referenceImages: true,
                },
              },
            },
            orderBy: { order: "asc" },
          },
        },
      },
    },
  });
}
