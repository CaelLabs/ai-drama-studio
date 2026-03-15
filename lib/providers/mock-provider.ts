import { storageProvider } from "@/lib/storage";

import type {
  GenerationTaskInput,
  ProviderCreateResult,
  ProviderQueryResult,
  ProviderResult,
  ProviderTaskContext,
  VideoGenerationProvider,
} from "@/lib/providers/types";

type MockProviderMetadata = {
  pollCount: number;
  requiredPolls: number;
  finalStatus: "success" | "failed";
  progress: number;
  referenceCount: number;
  consistencyWarning?: string;
};

function readMetadata(context?: ProviderTaskContext): MockProviderMetadata {
  const metadata = context?.providerMetadata ?? {};

  return {
    pollCount:
      typeof metadata.pollCount === "number" ? metadata.pollCount : 0,
    requiredPolls:
      typeof metadata.requiredPolls === "number"
        ? metadata.requiredPolls
        : 3,
    finalStatus:
      metadata.finalStatus === "failed" ? "failed" : "success",
    progress:
      typeof metadata.progress === "number" ? metadata.progress : 12,
    referenceCount:
      typeof metadata.referenceCount === "number"
        ? metadata.referenceCount
        : 0,
    consistencyWarning:
      typeof metadata.consistencyWarning === "string"
        ? metadata.consistencyWarning
        : undefined,
  };
}

function createInitialMetadata(input: GenerationTaskInput): MockProviderMetadata {
  return {
    pollCount: 0,
    requiredPolls: 2 + Math.floor(Math.random() * 3),
    finalStatus: Math.random() < 0.82 ? "success" : "failed",
    progress: 10 + Math.floor(Math.random() * 20),
    referenceCount: input.referenceImages.length,
    consistencyWarning:
      input.referenceImages.length === 0
        ? "No reference image was attached. Character consistency may be weaker."
        : undefined,
  };
}

export const mockProvider: VideoGenerationProvider = {
  key: "mock",
  label: "Mock Provider",
  async createGenerationTask(input: GenerationTaskInput): Promise<ProviderCreateResult> {
    const metadata = createInitialMetadata(input);

    return {
      taskId: `mock_${input.shotId}_${Date.now()}`,
      status: Math.random() < 0.35 ? "queued" : "generating",
      metadata,
    };
  },
  async queryTaskStatus(
    taskId: string,
    context?: ProviderTaskContext,
  ): Promise<ProviderQueryResult> {
    const metadata = readMetadata(context);
    const pollCount = metadata.pollCount + 1;
    const progress = Math.min(
      96,
      Math.max(
        metadata.progress,
        Math.round((pollCount / metadata.requiredPolls) * 100) - 8,
      ),
    );

    const nextMetadata: MockProviderMetadata = {
      ...metadata,
      pollCount,
      progress,
    };

    if (pollCount >= metadata.requiredPolls) {
      if (metadata.finalStatus === "failed") {
        return {
          status: "failed",
          progress: 100,
          errorMessage: `Mock provider failed task ${taskId} after ${pollCount} polls.`,
          metadata: nextMetadata,
        };
      }

      return {
        status: "success",
        progress: 100,
        metadata: {
          ...nextMetadata,
          progress: 100,
        },
      };
    }

    return {
      status: "generating",
      progress,
      metadata: nextMetadata,
    };
  },
  async getResult(taskId: string, context: ProviderTaskContext): Promise<ProviderResult> {
    const metadata = readMetadata(context);
    const manifest = {
      mode: "mock-video-asset",
      generatedAt: new Date().toISOString(),
      taskId,
      projectId: context.projectId,
      shotId: context.shotId,
      durationSec: context.durationSec,
      prompt: context.prompt,
      referenceCount: metadata.referenceCount,
      consistencyWarning: metadata.consistencyWarning ?? null,
      note: "This is a mock clip manifest. Replace the mock provider with a real adapter to obtain rendered video files.",
    };

    const stored = await storageProvider.saveText({
      folder: `outputs/generated/${context.projectId ?? "project"}`,
      fileName: `shot-${context.shotId ?? "unknown"}-${Date.now()}.json`,
      content: JSON.stringify(manifest, null, 2),
      mimeType: "application/json",
    });

    return {
      ...stored,
      durationSec: context.durationSec ?? 10,
      metadata: manifest,
    };
  },
};
