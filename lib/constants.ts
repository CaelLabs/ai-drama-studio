export const TASK_STATUS_VALUES = [
  "draft",
  "queued",
  "generating",
  "success",
  "failed",
] as const;

export const EXPORT_STATUS_VALUES = [
  "draft",
  "queued",
  "processing",
  "success",
  "failed",
] as const;

export const PROVIDER_VALUES = [
  "mock",
  "jimeng",
  "seedance",
  "kling",
] as const;

export type TaskStatusValue = (typeof TASK_STATUS_VALUES)[number];
export type ExportStatusValue = (typeof EXPORT_STATUS_VALUES)[number];
export type ProviderValue = (typeof PROVIDER_VALUES)[number];

export const NAV_ITEMS = [
  { href: "/", label: "Projects" },
  { href: "/projects/new", label: "New Project" },
  { href: "/settings", label: "Settings" },
] as const;

export const STATUS_BADGE_TONES: Record<
  TaskStatusValue | ExportStatusValue,
  string
> = {
  draft: "border-slate-300 bg-slate-100 text-slate-700",
  queued: "border-amber-300 bg-amber-100 text-amber-800",
  generating: "border-sky-300 bg-sky-100 text-sky-800",
  success: "border-emerald-300 bg-emerald-100 text-emerald-800",
  failed: "border-rose-300 bg-rose-100 text-rose-800",
  processing: "border-indigo-300 bg-indigo-100 text-indigo-800",
};

export const PROVIDER_LABELS: Record<ProviderValue, string> = {
  mock: "Mock Provider",
  jimeng: "JiMeng Adapter",
  seedance: "Seedance Adapter",
  kling: "Kling Adapter",
};

export const CAMERA_INSTRUCTIONS = [
  "24mm wide establishing shot with layered foreground depth",
  "35mm medium tracking shot following the character movement",
  "50mm over-the-shoulder shot focused on the emotional beat",
  "85mm close-up with shallow depth of field and strong eye contact",
  "low-angle push-in shot that amplifies tension",
  "handheld medium close-up with subtle instability for urgency",
];

export const MOTION_INSTRUCTIONS = [
  "controlled forward motion with a decisive subject turn",
  "slow lateral movement that reveals the environment",
  "short burst of action followed by a reactive pause",
  "measured character blocking with expressive gestures",
  "background activity that supports the lead performance",
  "rhythmic movement matched to the dramatic escalation",
];

export const DEFAULT_NEGATIVE_PROMPT =
  "low resolution, blurry face, extra limbs, deformed hands, broken anatomy, bad proportions, duplicate person, washed out lighting, text, watermark";

export const DEFAULT_PROMPT_TEMPLATE = {
  id: "default-cinematic-template",
  name: "Cinematic Default",
  positiveTemplate:
    "Create a cinematic short-drama shot. Title: {{title}}. Roles: {{roleSummary}}. Environment: {{environmentSummary}}. Camera: {{cameraInstruction}}. Motion: {{motionInstruction}}. Character profiles: {{characterProfiles}}. Consistency notes: {{consistencyNotes}}. Main prompt: {{promptText}}. Keep visual continuity with the provided character references whenever available.",
  negativeTemplate: DEFAULT_NEGATIVE_PROMPT,
};

export const DEFAULT_USER = {
  email: "demo@ai-drama-studio.local",
  name: "Demo Creator",
};

export const MOCK_EXPORT_NOTICE =
  "ffmpeg is unavailable or source clips are mocked, so this export is a simulated manifest for timeline review.";

export const CHARACTER_CONSISTENCY_WARNING =
  "Character consistency may be weaker because some bound roles do not have reference images.";

export const NO_CHARACTER_WARNING =
  "No project characters are bound to this shot, so identity continuity may be weaker.";

export const SETTINGS_ENV_FIELDS = [
  {
    key: "DEFAULT_PROVIDER",
    label: "Default Provider",
    description:
      "Current provider selection. Keep `mock` for local demo, or switch to `jimeng`, `seedance`, `kling` after implementing adapters.",
  },
  {
    key: "JIMENG_API_KEY",
    label: "JiMeng API Key",
    description:
      "Reserved env entry for future JiMeng provider integration in `lib/providers/jimeng-provider.ts`.",
  },
  {
    key: "SEEDANCE_API_KEY",
    label: "Seedance API Key",
    description:
      "Reserved env entry for future Seedance provider integration in `lib/providers/seedance-provider.ts`.",
  },
  {
    key: "KLING_API_KEY",
    label: "Kling API Key",
    description:
      "Reserved env entry for future Kling provider integration in `lib/providers/kling-provider.ts`.",
  },
] as const;
