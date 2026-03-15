import {
  CAMERA_INSTRUCTIONS,
  DEFAULT_NEGATIVE_PROMPT,
  MOTION_INSTRUCTIONS,
} from "@/lib/constants";
import { clipText } from "@/lib/utils";

import type {
  ParsedScene,
  ParsedScriptResult,
  ParsedShot,
  ScriptParserCharacter,
  ScriptParserInput,
} from "@/lib/script-parser/types";

const SENTENCE_SPLIT_REGEX = /(?<=[。！？.!?])\s*|\n+/;
const CLAUSE_SPLIT_REGEX = /[，,；;]/;

function trimBeats(beats: string[]) {
  const queue = [...beats];

  while (queue.length > 10) {
    let mergeIndex = 0;
    let minCombinedLength = Number.POSITIVE_INFINITY;

    for (let index = 0; index < queue.length - 1; index += 1) {
      const combinedLength = queue[index].length + queue[index + 1].length;
      if (combinedLength < minCombinedLength) {
        minCombinedLength = combinedLength;
        mergeIndex = index;
      }
    }

    queue.splice(
      mergeIndex,
      2,
      `${queue[mergeIndex]} ${queue[mergeIndex + 1]}`.trim(),
    );
  }

  return queue;
}

function splitIntoBeats(story: string) {
  const sentences = story
    .replace(/\r/g, "")
    .split(SENTENCE_SPLIT_REGEX)
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (sentences.length >= 8) {
    return trimBeats(sentences);
  }

  const extended = [...sentences];

  while (extended.length < 8 && extended.length > 0) {
    const longestIndex = extended.reduce((selectedIndex, current, index, arr) =>
      current.length > arr[selectedIndex].length ? index : selectedIndex,
    0);

    const target = extended[longestIndex];
    const fragments = target
      .split(CLAUSE_SPLIT_REGEX)
      .map((fragment) => fragment.trim())
      .filter(Boolean);

    if (fragments.length <= 1) {
      break;
    }

    extended.splice(longestIndex, 1, fragments[0], fragments.slice(1).join("，"));
  }

  return trimBeats(extended);
}

function detectCharacters(
  beat: string,
  characters: ScriptParserCharacter[],
): string[] {
  const hits = characters
    .filter((character) => beat.includes(character.name))
    .map((character) => character.name);

  if (hits.length > 0) {
    return hits;
  }

  return characters.slice(0, 2).map((character) => character.name);
}

function inferEnvironment(text: string) {
  const lowered = text.toLowerCase();

  if (/雨|storm|rain|downpour/.test(lowered)) {
    return "Rain-soaked exterior with reflective surfaces and tense atmosphere";
  }
  if (/夜|night|midnight|moon/.test(lowered)) {
    return "Low-light night scene with focused contrast and practical highlights";
  }
  if (/办公室|office|meeting|conference/.test(lowered)) {
    return "Modern interior workspace with structured blocking and layered background";
  }
  if (/街|road|alley|station|platform/.test(lowered)) {
    return "Urban exterior with depth, movement, and ambient crowd energy";
  }
  if (/家|room|kitchen|apartment|bedroom/.test(lowered)) {
    return "Intimate domestic interior with grounded lived-in texture";
  }
  if (/医院|hospital|clinic/.test(lowered)) {
    return "Clean high-pressure medical setting with bright, clinical lighting";
  }

  return "Grounded cinematic setting that supports character-driven drama";
}

function inferMotion(beat: string, index: number) {
  const lowered = beat.toLowerCase();

  if (/跑|rush|chase|sprint|冲/.test(lowered)) {
    return "Fast pursuit movement with visible urgency and kinetic camera response";
  }
  if (/看|gaze|stare|望/.test(lowered)) {
    return "Subtle head turn and eye-line shift that carries emotional tension";
  }
  if (/拥抱|hold|touch|握/.test(lowered)) {
    return "Measured physical interaction with emphasis on contact and hesitation";
  }
  if (/争吵|shout|argue|confront/.test(lowered)) {
    return "Escalating gestures and aggressive blocking between opposing characters";
  }

  return MOTION_INSTRUCTIONS[index % MOTION_INSTRUCTIONS.length];
}

function inferDuration(beat: string, index: number): 10 | 15 {
  if (
    beat.length > 48 ||
    index === 1 ||
    /突然|finally|reveal|真相|秘密|当众|直播/.test(beat)
  ) {
    return 15;
  }

  return index % 3 === 0 ? 15 : 10;
}

function buildPromptText(beat: string, shot: Omit<ParsedShot, "promptText">) {
  return [
    clipText(beat, 120),
    shot.environmentSummary,
    `Focus on ${shot.roleSummary}.`,
    `Use ${shot.cameraInstruction}.`,
    `Motion: ${shot.motionInstruction}.`,
  ].join(" ");
}

function buildScenes(
  beats: string[],
  characters: ScriptParserCharacter[],
): ParsedScene[] {
  const sceneSize = beats.length <= 8 ? 2 : 3;
  const scenes: ParsedScene[] = [];
  let shotOrder = 1;

  for (let index = 0; index < beats.length; index += sceneSize) {
    const sceneBeats = beats.slice(index, index + sceneSize);
    const sceneOrder = scenes.length + 1;
    const sceneExcerpt = sceneBeats.join(" ");
    const environmentSummary = inferEnvironment(sceneExcerpt);

    const shots: ParsedShot[] = sceneBeats.map((beat, beatIndex) => {
      const characterNames = detectCharacters(beat, characters);

      const draftShot = {
        order: shotOrder,
        sceneOrder,
        title: `Shot ${shotOrder}: ${clipText(beat, 24)}`,
        durationSec: inferDuration(beat, shotOrder) as 10 | 15,
        roleSummary:
          characterNames.length > 0
            ? `${characterNames.join(" / ")} carry the emotional action`
            : "Lead character drives the beat",
        environmentSummary,
        cameraInstruction:
          CAMERA_INSTRUCTIONS[(shotOrder - 1) % CAMERA_INSTRUCTIONS.length],
        motionInstruction: inferMotion(beat, beatIndex),
        negativePrompt: DEFAULT_NEGATIVE_PROMPT,
        characterNames,
        sourceExcerpt: beat,
      };

      const shot: ParsedShot = {
        ...draftShot,
        promptText: buildPromptText(beat, draftShot),
      };

      shotOrder += 1;
      return shot;
    });

    scenes.push({
      order: sceneOrder,
      title: `Scene ${sceneOrder}`,
      summary: clipText(sceneExcerpt, 160),
      environmentSummary,
      sourceExcerpt: sceneExcerpt,
      shots,
    });
  }

  return scenes;
}

export function parseScript(input: ScriptParserInput): ParsedScriptResult {
  const story = input.story.trim();

  if (!story) {
    return { scenes: [], estimatedDurationSec: 0 };
  }

  const beats = splitIntoBeats(story);
  const scenes = buildScenes(beats, input.characters);
  const estimatedDurationSec = scenes
    .flatMap((scene) => scene.shots)
    .reduce((sum, shot) => sum + shot.durationSec, 0);

  return {
    scenes,
    estimatedDurationSec,
  };
}
