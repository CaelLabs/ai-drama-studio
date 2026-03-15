import { env } from "@/lib/env";

import type { VideoGenerationProvider } from "@/lib/providers/types";

function createUnsupportedProvider(
  key: "jimeng" | "seedance" | "kling",
  label: string,
  envKey: string,
): VideoGenerationProvider {
  return {
    key,
    label,
    async createGenerationTask() {
      throw new Error(
        `${label} is not implemented yet. Add your integration in lib/providers/${key}-provider.ts and configure ${envKey}.`,
      );
    },
    async queryTaskStatus() {
      throw new Error(
        `${label} is not implemented yet. Missing adapter and API configuration.`,
      );
    },
    async getResult() {
      throw new Error(
        `${label} is not implemented yet. Missing adapter and API configuration.`,
      );
    },
  };
}

export const jimengProvider = createUnsupportedProvider(
  "jimeng",
  "JiMeng Adapter",
  "JIMENG_API_KEY",
);

export const seedanceProvider = createUnsupportedProvider(
  "seedance",
  "Seedance Adapter",
  "SEEDANCE_API_KEY",
);

export const klingProvider = createUnsupportedProvider(
  "kling",
  "Kling Adapter",
  "KLING_API_KEY",
);

export function providerIsConfigured(key: "jimeng" | "seedance" | "kling") {
  switch (key) {
    case "jimeng":
      return Boolean(env.JIMENG_API_KEY);
    case "seedance":
      return Boolean(env.SEEDANCE_API_KEY);
    case "kling":
      return Boolean(env.KLING_API_KEY);
  }
}
