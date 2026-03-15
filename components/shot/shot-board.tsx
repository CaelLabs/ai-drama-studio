"use client";

import { startTransition, useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { ShotCard } from "@/components/shot/shot-card";

type ShotBoardShot = {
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

export function ShotBoard({
  projectId,
  initialShots,
  initialWarnings = [],
}: {
  projectId: string;
  initialShots: ShotBoardShot[];
  initialWarnings?: string[];
}) {
  const [shots, setShots] = useState(initialShots);
  const [projectWarnings, setProjectWarnings] = useState(initialWarnings);
  const [retryingShotId, setRetryingShotId] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasActiveTasks = shots.some((shot) =>
    ["queued", "generating"].includes(shot.status),
  );

  const refreshShots = useCallback(async () => {
    const response = await fetch(`/api/projects/${projectId}/shots`);
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error ?? "Failed to load shots.");
    }

    startTransition(() => {
      setShots(payload.project.shots);
      setProjectWarnings(payload.project.warnings ?? []);
    });
  }, [projectId]);

  const pollTasks = useCallback(async () => {
    setPolling(true);
    setError(null);

    try {
      const response = await fetch(`/api/projects/${projectId}/tasks/poll`, {
        method: "POST",
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to poll tasks.");
      }

      startTransition(() => {
        setShots(payload.project.shots);
        setProjectWarnings(payload.project.warnings ?? []);
      });
    } catch (pollError) {
      setError(pollError instanceof Error ? pollError.message : "Unknown error.");
    } finally {
      setPolling(false);
    }
  }, [projectId]);

  useEffect(() => {
    setShots(initialShots);
    setProjectWarnings(initialWarnings);
  }, [initialShots, initialWarnings]);

  useEffect(() => {
    if (!hasActiveTasks) {
      return;
    }

    const timer = window.setInterval(() => {
      void pollTasks();
    }, 5000);

    return () => window.clearInterval(timer);
  }, [hasActiveTasks, pollTasks]);

  async function handleRetry(shotId: string) {
    setRetryingShotId(shotId);
    setError(null);

    try {
      const response = await fetch(`/api/shots/${shotId}/retry`, {
        method: "POST",
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to retry shot.");
      }

      startTransition(() => {
        setShots(payload.project.shots);
        setProjectWarnings(payload.project.warnings ?? []);
      });
    } catch (retryError) {
      setError(
        retryError instanceof Error ? retryError.message : "Unknown error.",
      );
    } finally {
      setRetryingShotId(null);
    }
  }

  return (
    <div className="space-y-4">
      {projectWarnings.length > 0 ? (
        <div className="rounded-[28px] border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
          {projectWarnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] border border-white/60 bg-white/75 px-5 py-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
            Task polling
          </p>
          <p className="mt-2 text-sm text-slate-600">
            {hasActiveTasks
              ? "Queued and generating shots are polled every 5 seconds."
              : "No active generation tasks right now."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void refreshShots()}
            disabled={polling}
          >
            Refresh Shots
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void pollTasks()}
            disabled={polling}
          >
            {polling ? "Polling..." : "Poll Now"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {shots.map((shot) => (
          <ShotCard
            key={shot.id}
            shot={shot}
            retrying={retryingShotId === shot.id}
            onRetry={handleRetry}
          />
        ))}
      </div>
    </div>
  );
}
