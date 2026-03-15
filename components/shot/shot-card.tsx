import Image from "next/image";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDuration } from "@/lib/utils";

export function ShotCard({
  shot,
  onRetry,
  retrying,
}: {
  shot: {
    id: string;
    order: number;
    title: string;
    sceneTitle: string;
    durationSec: number;
    roleSummary: string;
    environmentSummary: string;
    cameraInstruction: string;
    motionInstruction: string;
    negativePrompt: string;
    promptText: string;
    status: string;
    consistencyWarnings: string[];
    latestTask: {
      status: string;
      provider: string;
      errorMessage?: string | null;
      attempts: number;
      progress: number | null;
    } | null;
    characters: Array<{
      id: string;
      name: string;
      profileSummary?: string | null;
      referenceImages: Array<{
        id: string;
        publicUrl: string;
        label: string;
      }>;
    }>;
    assets: Array<{
      id: string;
      publicUrl: string;
      mimeType: string;
    }>;
  };
  onRetry: (shotId: string) => void;
  retrying?: boolean;
}) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-4 border-b border-slate-200/80 pb-5 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
            {shot.sceneTitle} · Shot {shot.order}
          </p>
          <CardTitle>{shot.title}</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={shot.status} />
            {shot.latestTask ? (
              <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500">
                {shot.latestTask.provider} · {shot.latestTask.attempts}x
              </span>
            ) : null}
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500">
              {formatDuration(shot.durationSec)}
            </span>
            {shot.latestTask?.progress !== null ? (
              <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500">
                {shot.latestTask?.progress}%
              </span>
            ) : null}
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => onRetry(shot.id)}
          disabled={retrying}
          className="gap-2"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {retrying ? "Retrying..." : "Retry Shot"}
        </Button>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {shot.consistencyWarnings.length > 0 ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {shot.consistencyWarnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-white/75 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Roles
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">{shot.roleSummary}</p>
          </div>
          <div className="rounded-2xl bg-white/75 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Environment
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {shot.environmentSummary}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Camera
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {shot.cameraInstruction}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Motion
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {shot.motionInstruction}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-slate-950 p-5 text-white">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
            Prompt
          </p>
          <p className="mt-3 text-sm leading-7 text-slate-100">{shot.promptText}</p>
          <p className="mt-4 text-xs leading-6 text-slate-400">
            Negative: {shot.negativePrompt}
          </p>
        </div>

        <div className="space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
            Character references
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {shot.characters.map((character) => (
              <div
                key={character.id}
                className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-3"
              >
                <Image
                  src={
                    character.referenceImages[0]?.publicUrl ??
                    "/placeholders/portrait-fallback.svg"
                  }
                  alt={character.name}
                  width={64}
                  height={64}
                  className="h-16 w-16 rounded-2xl object-cover"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {character.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {character.referenceImages[0]?.label ?? "No image"}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    {character.profileSummary || "No profile summary"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <span>
            Asset:
            {" "}
            {shot.assets[0] ? (
              <a
                href={shot.assets[0].publicUrl}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-slate-950 underline underline-offset-4"
              >
                Open latest result
              </a>
            ) : (
              "waiting"
            )}
          </span>
          {shot.latestTask?.errorMessage ? (
            <span className="text-rose-600">{shot.latestTask.errorMessage}</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
