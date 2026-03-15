import type { ProviderValue } from "@/lib/constants";

export interface GenerationTaskInput {
  projectId: string;
  shotId: string;
  title: string;
  prompt: string;
  negativePrompt: string;
  durationSec: number;
  referenceImages: Array<{
    characterName: string;
    publicUrl: string;
    visualDescription?: string | null;
  }>;
}

export interface ProviderCreateResult {
  taskId: string;
  status: "queued" | "generating";
  metadata?: Record<string, unknown>;
}

export interface ProviderTaskContext {
  projectId?: string;
  shotId?: string;
  startedAt?: Date | null;
  durationSec?: number;
  prompt?: string;
  providerMetadata?: Record<string, unknown> | null;
}

export interface ProviderQueryResult {
  status: "queued" | "generating" | "success" | "failed";
  progress: number;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

export interface ProviderResult {
  storagePath: string;
  publicUrl: string;
  mimeType: string;
  durationSec: number;
  metadata?: Record<string, unknown>;
}

export interface VideoGenerationProvider {
  key: ProviderValue;
  label: string;
  createGenerationTask(input: GenerationTaskInput): Promise<ProviderCreateResult>;
  queryTaskStatus(
    taskId: string,
    context?: ProviderTaskContext,
  ): Promise<ProviderQueryResult>;
  getResult(taskId: string, context: ProviderTaskContext): Promise<ProviderResult>;
}
