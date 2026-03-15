"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDateTime } from "@/lib/utils";

export function TimelineExportPanel({
  projectId,
  shots,
  exportJobs,
}: {
  projectId: string;
  shots: Array<{
    id: string;
    order: number;
    title: string;
    durationSec: number;
    status: string;
    latestAsset: {
      publicUrl: string;
      mimeType: string;
    } | null;
  }>;
  exportJobs: Array<{
    id: string;
    status: string;
    errorMessage: string | null;
    publicUrl: string | null;
    mimeType: string | null;
    createdAt: string;
    completedAt: string | null;
  }>;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/projects/${projectId}/export`, {
        method: "POST",
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to export project.");
      }

      startTransition(() => {
        router.refresh();
      });
    } catch (exportError) {
      setError(
        exportError instanceof Error ? exportError.message : "Unknown error.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1.25fr_0.9fr]">
      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
          <CardDescription>
            Clips are ordered by shot index. Export tries ffmpeg first and falls back to a mock manifest when local video tooling is unavailable.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {shots.map((shot) => (
            <div
              key={shot.id}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-4 md:flex-row md:items-center md:justify-between"
            >
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
                  Clip {shot.order}
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {shot.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">{shot.durationSec}s</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={shot.status} />
                {shot.latestAsset ? (
                  <a
                    href={shot.latestAsset.publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium text-slate-900 underline underline-offset-4"
                  >
                    Open clip
                  </a>
                ) : (
                  <span className="text-sm text-slate-400">No asset</span>
                )}
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button onClick={handleExport} disabled={submitting}>
              {submitting ? "Exporting..." : "Export Timeline"}
            </Button>
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export Jobs</CardTitle>
          <CardDescription>Recent export records and output entries.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {exportJobs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300/80 bg-slate-50/70 p-4 text-sm text-slate-500">
              No export job yet.
            </div>
          ) : null}

          {exportJobs.map((job) => (
            <div
              key={job.id}
              className="rounded-2xl border border-slate-200/80 bg-white/80 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-900">{job.id}</p>
                <StatusBadge status={job.status} />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Created {formatDateTime(job.createdAt)}
              </p>
              {job.completedAt ? (
                <p className="mt-1 text-xs text-slate-500">
                  Completed {formatDateTime(job.completedAt)}
                </p>
              ) : null}
              {job.errorMessage ? (
                <p className="mt-2 text-sm text-rose-600">{job.errorMessage}</p>
              ) : null}
              {job.publicUrl ? (
                <a
                  href={job.publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex text-sm font-medium text-slate-900 underline underline-offset-4"
                >
                  Open export
                </a>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
