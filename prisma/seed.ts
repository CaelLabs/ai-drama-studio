import {
  AssetKind,
  ExportStatus,
  ProjectStatus,
  ProviderKind,
  TaskStatus,
} from "@prisma/client";

import {
  DEFAULT_NEGATIVE_PROMPT,
  DEFAULT_PROMPT_TEMPLATE,
  DEFAULT_USER,
} from "@/lib/constants";
import { db } from "@/lib/db";

async function main() {
  const user = await db.user.upsert({
    where: { email: DEFAULT_USER.email },
    update: { name: DEFAULT_USER.name },
    create: DEFAULT_USER,
  });

  await db.promptTemplate.upsert({
    where: { id: DEFAULT_PROMPT_TEMPLATE.id },
    update: {
      userId: user.id,
      name: DEFAULT_PROMPT_TEMPLATE.name,
      provider: ProviderKind.MOCK,
      positiveTemplate: DEFAULT_PROMPT_TEMPLATE.positiveTemplate,
      negativeTemplate: DEFAULT_PROMPT_TEMPLATE.negativeTemplate,
      isDefault: true,
    },
    create: {
      id: DEFAULT_PROMPT_TEMPLATE.id,
      userId: user.id,
      name: DEFAULT_PROMPT_TEMPLATE.name,
      provider: ProviderKind.MOCK,
      positiveTemplate: DEFAULT_PROMPT_TEMPLATE.positiveTemplate,
      negativeTemplate: DEFAULT_PROMPT_TEMPLATE.negativeTemplate,
      isDefault: true,
    },
  });

  const storyText =
    "深夜暴雨里，快递员林夏冲进地铁站，怀里紧抱一只旧录音笔。她看到财经主播顾川正在直播，立刻意识到录音里的人就是他失踪多年的父亲。另一边，顾家的保镖已经封锁出口，林夏只能借着列车进站制造混乱。顾川追上她，两人在空无一人的站台上对峙，林夏质问他为何隐瞒父亲当年的坠楼真相。顾川第一次动摇，承认录音里的声音来自顾家董事长。保镖逼近时，林夏把录音上传云端，列车轰鸣声里，顾川选择转身拦住自己人。最终，直播镜头重新亮起，顾川当众播放录音，顾家帝国开始崩塌。";

  const project = await db.project.upsert({
    where: { slug: "midnight-courier" },
    update: {
      userId: user.id,
      title: "Midnight Courier",
      logline:
        "A desperate courier races through the city night to deliver a truth that can destroy a family empire.",
      storyText,
      status: ProjectStatus.ACTIVE,
      totalDurationSec: 120,
    },
    create: {
      userId: user.id,
      title: "Midnight Courier",
      slug: "midnight-courier",
      logline:
        "A desperate courier races through the city night to deliver a truth that can destroy a family empire.",
      storyText,
      status: ProjectStatus.ACTIVE,
      totalDurationSec: 120,
    },
  });

  await db.videoAsset.deleteMany({ where: { projectId: project.id } });
  await db.generationTask.deleteMany({ where: { projectId: project.id } });
  await db.shotCharacter.deleteMany({ where: { shot: { projectId: project.id } } });
  await db.shot.deleteMany({ where: { projectId: project.id } });
  await db.scene.deleteMany({ where: { projectId: project.id } });
  await db.referenceImage.deleteMany({
    where: { character: { projectId: project.id } },
  });
  await db.character.deleteMany({ where: { projectId: project.id } });
  await db.exportJob.deleteMany({ where: { projectId: project.id } });

  const linxia = await db.character.create({
    data: {
      projectId: project.id,
      name: "林夏",
      bio: "年轻快递员，外表冷静，内心执拗。",
      profileSummary:
        "年轻快递员，习惯在高压环境下迅速决断，面对真相时会持续推进事件。",
      visualDescription: "wet black jacket, messenger bag, determined gaze",
      referenceImages: {
        create: {
          label: "林夏参考图",
          storagePath: "placeholders/linxia.svg",
          publicUrl: "/placeholders/linxia.svg",
          mimeType: "image/svg+xml",
          fileSize: 0,
        },
      },
    },
  });

  const guchuan = await db.character.create({
    data: {
      projectId: project.id,
      name: "顾川",
      bio: "财经主播，精英气质，压抑着家族秘密。",
      profileSummary:
        "表面镇定克制，内在被家族秘密撕扯，情绪变化主要通过眼神与迟疑体现。",
      visualDescription:
        "tailored dark coat, broadcaster earpiece, conflicted expression",
      referenceImages: {
        create: {
          label: "顾川参考图",
          storagePath: "placeholders/guchuan.svg",
          publicUrl: "/placeholders/guchuan.svg",
          mimeType: "image/svg+xml",
          fileSize: 0,
        },
      },
    },
  });

  const sceneOne = await db.scene.create({
    data: {
      projectId: project.id,
      order: 1,
      title: "Scene 1",
      summary: "暴雨夜，林夏带着录音笔冲进地铁站，顾川正在直播。",
      environmentSummary:
        "Rain-soaked urban subway station with hard reflections and late-night urgency",
      sourceExcerpt:
        "深夜暴雨里，快递员林夏冲进地铁站，怀里紧抱一只旧录音笔。她看到财经主播顾川正在直播，立刻意识到录音里的人就是他失踪多年的父亲。",
    },
  });

  const sceneTwo = await db.scene.create({
    data: {
      projectId: project.id,
      order: 2,
      title: "Scene 2",
      summary: "保镖封锁出口，林夏与顾川在站台对峙，真相被逼近。",
      environmentSummary:
        "Tense empty platform with incoming train energy and compressed dramatic space",
      sourceExcerpt:
        "顾家的保镖已经封锁出口，林夏只能借着列车进站制造混乱。顾川追上她，两人在空无一人的站台上对峙。",
    },
  });

  const shotOne = await db.shot.create({
    data: {
      projectId: project.id,
      sceneId: sceneOne.id,
      order: 1,
      title: "Shot 1: 暴雨入站",
      durationSec: 15,
      roleSummary: "林夏独自承担叙事推动，展示被追赶的压迫感",
      environmentSummary: sceneOne.environmentSummary,
      cameraInstruction: "24mm wide establishing shot with layered foreground depth",
      motionInstruction:
        "Fast pursuit movement with visible urgency and kinetic camera response",
      negativePrompt: DEFAULT_NEGATIVE_PROMPT,
      promptText:
        "Create a cinematic short-drama shot. Title: Shot 1: 暴雨入站. Roles: 林夏 carry the emotional action. Environment: Rain-soaked urban subway station with hard reflections and late-night urgency. Camera: 24mm wide establishing shot with layered foreground depth. Motion: Fast pursuit movement with visible urgency and kinetic camera response. Character profiles: 林夏: 年轻快递员，习惯在高压环境下迅速决断，面对真相时会持续推进事件。 Consistency notes: Reference images and character profiles are available for continuity. Main prompt: Rain-soaked subway entrance at midnight. Lin Xia bursts through the frame clutching an old recorder, water splashing under harsh station lights.",
      sourceExcerpt:
        "深夜暴雨里，快递员林夏冲进地铁站，怀里紧抱一只旧录音笔。",
      status: TaskStatus.SUCCESS,
      shotCharacters: {
        create: [{ characterId: linxia.id, order: 0 }],
      },
    },
  });

  const shotTwo = await db.shot.create({
    data: {
      projectId: project.id,
      sceneId: sceneOne.id,
      order: 2,
      title: "Shot 2: 直播识别",
      durationSec: 10,
      roleSummary: "林夏与顾川建立冲突关系，秘密开始显形",
      environmentSummary: sceneOne.environmentSummary,
      cameraInstruction: "50mm over-the-shoulder shot focused on the emotional beat",
      motionInstruction: "Measured character blocking with expressive gestures",
      negativePrompt: DEFAULT_NEGATIVE_PROMPT,
      promptText:
        "Create a cinematic short-drama shot. Title: Shot 2: 直播识别. Roles: 林夏 / 顾川 carry the emotional action. Environment: Rain-soaked urban subway station with hard reflections and late-night urgency. Camera: 50mm over-the-shoulder shot focused on the emotional beat. Motion: Measured character blocking with expressive gestures. Character profiles: 林夏: 年轻快递员，习惯在高压环境下迅速决断，面对真相时会持续推进事件。 顾川: 表面镇定克制，内在被家族秘密撕扯，情绪变化主要通过眼神与迟疑体现。 Consistency notes: Reference images and character profiles are available for continuity. Main prompt: Inside the station, Lin Xia watches Gu Chuan's live broadcast and realizes the voice on the recorder belongs to his missing father.",
      sourceExcerpt:
        "她看到财经主播顾川正在直播，立刻意识到录音里的人就是他失踪多年的父亲。",
      status: TaskStatus.GENERATING,
      shotCharacters: {
        create: [
          { characterId: linxia.id, order: 0 },
          { characterId: guchuan.id, order: 1 },
        ],
      },
    },
  });

  const shotThree = await db.shot.create({
    data: {
      projectId: project.id,
      sceneId: sceneTwo.id,
      order: 3,
      title: "Shot 3: 站台对峙",
      durationSec: 15,
      roleSummary: "林夏与顾川正面对峙，真相压迫感提升",
      environmentSummary: sceneTwo.environmentSummary,
      cameraInstruction:
        "85mm close-up with shallow depth of field and strong eye contact",
      motionInstruction:
        "Escalating gestures and aggressive blocking between opposing characters",
      negativePrompt: DEFAULT_NEGATIVE_PROMPT,
      promptText:
        "Create a cinematic short-drama shot. Title: Shot 3: 站台对峙. Roles: 林夏 / 顾川 carry the emotional action. Environment: Tense empty platform with incoming train energy and compressed dramatic space. Camera: 85mm close-up with shallow depth of field and strong eye contact. Motion: Escalating gestures and aggressive blocking between opposing characters. Character profiles: 林夏: 年轻快递员，习惯在高压环境下迅速决断，面对真相时会持续推进事件。 顾川: 表面镇定克制，内在被家族秘密撕扯，情绪变化主要通过眼神与迟疑体现。 Consistency notes: Reference images and character profiles are available for continuity. Main prompt: Empty platform confrontation as security closes in.",
      sourceExcerpt:
        "顾川追上她，两人在空无一人的站台上对峙，林夏质问他为何隐瞒父亲当年的坠楼真相。",
      status: TaskStatus.FAILED,
      shotCharacters: {
        create: [
          { characterId: linxia.id, order: 0 },
          { characterId: guchuan.id, order: 1 },
        ],
      },
    },
  });

  const taskOne = await db.generationTask.create({
    data: {
      projectId: project.id,
      shotId: shotOne.id,
      provider: ProviderKind.MOCK,
      status: TaskStatus.SUCCESS,
      externalTaskId: "mock_seed_shot_1",
      attempts: 1,
      queuedAt: new Date(),
      startedAt: new Date(),
      completedAt: new Date(),
      inputSnapshot: {
        prompt: shotOne.promptText,
        characterNames: ["林夏"],
      },
      providerMetadata: {
        pollCount: 3,
        requiredPolls: 3,
        finalStatus: "success",
        progress: 100,
        referenceCount: 1,
      },
      outputSnapshot: { publicUrl: "/outputs/clip-1.json" },
    },
  });

  await db.generationTask.create({
    data: {
      projectId: project.id,
      shotId: shotTwo.id,
      provider: ProviderKind.MOCK,
      status: TaskStatus.GENERATING,
      externalTaskId: "mock_seed_shot_2",
      attempts: 1,
      queuedAt: new Date(),
      startedAt: new Date(Date.now() - 2000),
      inputSnapshot: {
        prompt: shotTwo.promptText,
        characterNames: ["林夏", "顾川"],
      },
      providerMetadata: {
        pollCount: 1,
        requiredPolls: 3,
        finalStatus: "success",
        progress: 42,
        referenceCount: 2,
      },
    },
  });

  await db.generationTask.create({
    data: {
      projectId: project.id,
      shotId: shotThree.id,
      provider: ProviderKind.MOCK,
      status: TaskStatus.FAILED,
      externalTaskId: "mock_seed_shot_3",
      attempts: 1,
      queuedAt: new Date(),
      startedAt: new Date(),
      completedAt: new Date(),
      errorMessage: "Mock provider failed task mock_seed_shot_3 after 2 polls.",
      inputSnapshot: {
        prompt: shotThree.promptText,
        characterNames: ["林夏", "顾川"],
      },
      providerMetadata: {
        pollCount: 2,
        requiredPolls: 2,
        finalStatus: "failed",
        progress: 100,
        referenceCount: 2,
      },
    },
  });

  await db.videoAsset.create({
    data: {
      projectId: project.id,
      shotId: shotOne.id,
      generationTaskId: taskOne.id,
      kind: AssetKind.SHOT_VIDEO,
      storagePath: "outputs/clip-1.json",
      publicUrl: "/outputs/clip-1.json",
      mimeType: "application/json",
      durationSec: 15,
      metadata: { mock: true },
    },
  });

  const exportJob = await db.exportJob.create({
    data: {
      projectId: project.id,
      status: ExportStatus.SUCCESS,
      outputPath: "outputs/export-midnight-courier.json",
      publicUrl: "/outputs/export-midnight-courier.json",
      mimeType: "application/json",
      startedAt: new Date(),
      completedAt: new Date(),
      log: { mode: "mock" },
    },
  });

  await db.videoAsset.create({
    data: {
      projectId: project.id,
      exportJobId: exportJob.id,
      kind: AssetKind.EXPORT_VIDEO,
      storagePath: "outputs/export-midnight-courier.json",
      publicUrl: "/outputs/export-midnight-courier.json",
      mimeType: "application/json",
      metadata: { mock: true },
    },
  });

  console.log(
    JSON.stringify(
      {
        seeded: true,
        userId: user.id,
        projectId: project.id,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
