export interface ScriptParserCharacter {
  name: string;
  bio?: string | null;
  profileSummary?: string | null;
  visualDescription?: string | null;
}

export interface ScriptParserInput {
  story: string;
  characters: ScriptParserCharacter[];
  targetDurationSec?: number;
}

export interface ParsedShot {
  order: number;
  sceneOrder: number;
  title: string;
  durationSec: 10 | 15;
  roleSummary: string;
  environmentSummary: string;
  cameraInstruction: string;
  motionInstruction: string;
  negativePrompt: string;
  promptText: string;
  characterNames: string[];
  sourceExcerpt: string;
}

export interface ParsedScene {
  order: number;
  title: string;
  summary: string;
  environmentSummary: string;
  sourceExcerpt: string;
  shots: ParsedShot[];
}

export interface ParsedScriptResult {
  scenes: ParsedScene[];
  estimatedDurationSec: number;
}
