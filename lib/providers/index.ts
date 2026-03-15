import { env } from "@/lib/env";
import { PROVIDER_LABELS, type ProviderValue } from "@/lib/constants";
import { jimengProvider } from "@/lib/providers/jimeng-provider";
import { klingProvider } from "@/lib/providers/kling-provider";
import { mockProvider } from "@/lib/providers/mock-provider";
import { seedanceProvider } from "@/lib/providers/seedance-provider";

import type { VideoGenerationProvider } from "@/lib/providers/types";

const providerRegistry: Record<ProviderValue, VideoGenerationProvider> = {
  mock: mockProvider,
  jimeng: jimengProvider,
  seedance: seedanceProvider,
  kling: klingProvider,
};

export function getGenerationProvider(
  provider: ProviderValue = env.DEFAULT_PROVIDER,
) {
  return providerRegistry[provider] ?? mockProvider;
}

export const providerOptions = Object.entries(PROVIDER_LABELS).map(
  ([key, label]) => ({
    key: key as ProviderValue,
    label,
  }),
);
