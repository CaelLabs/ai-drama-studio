import { z } from "zod";

import { PROVIDER_VALUES } from "@/lib/constants";

const envSchema = z.object({
  DATABASE_URL: z.string().optional(),
  APP_URL: z.string().url().default("http://localhost:3000"),
  DEFAULT_PROVIDER: z.enum(PROVIDER_VALUES).default("mock"),
  STORAGE_ROOT: z.string().default("public"),
  UPLOAD_DIR: z.string().default("uploads"),
  OUTPUT_DIR: z.string().default("outputs"),
  MOCK_PROVIDER_DELAY_MS: z.coerce.number().min(1000).default(4500),
  JIMENG_API_KEY: z.string().optional(),
  SEEDANCE_API_KEY: z.string().optional(),
  KLING_API_KEY: z.string().optional(),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.warn("Invalid env configuration. Falling back to safe defaults.");
}

export const env = parsedEnv.success
  ? parsedEnv.data
  : envSchema.parse({
      APP_URL: "http://localhost:3000",
      DEFAULT_PROVIDER: "mock",
      STORAGE_ROOT: "public",
      UPLOAD_DIR: "uploads",
      OUTPUT_DIR: "outputs",
      MOCK_PROVIDER_DELAY_MS: "4500",
    });
