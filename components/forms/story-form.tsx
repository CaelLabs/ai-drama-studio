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

export function StoryForm({
  projectId,
  initialStory,
  initialWarnings = [],
}: {
  projectId: string;
  initialStory: string | null;
  initialWarnings?: string[];
}) {
  const router = useRouter();
  const [story, setStory] = useState(initialStory ?? "");
  const [submitting, setSubmitting] = useState<"save" | "parse" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>(initialWarnings);
  const [error, setError] = useState<string | null>(null);

  async function saveDraft() {
    const response = await fetch(`/api/projects/${projectId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ storyText: story }),
    });
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error ?? "Failed to save story draft.");
    }

    setMessage(payload.message ?? "Story draft saved.");
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting("save");
    setMessage(null);
    setError(null);

    try {
      await saveDraft();
      startTransition(() => {
        router.refresh();
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Unknown error.",
      );
    } finally {
      setSubmitting(null);
    }
  }

  async function handleParse() {
    setSubmitting("parse");
    setMessage(null);
    setError(null);

    try {
      if (!story.trim()) {
        throw new Error("Story text is required before parsing.");
      }

      const response = await fetch(`/api/projects/${projectId}/parse`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ story }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to parse script.");
      }

      setWarnings(payload.warnings ?? []);
      setMessage(payload.message ?? "Story parsed successfully.");

      startTransition(() => {
        router.refresh();
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Unknown error.",
      );
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Story Input</CardTitle>
        <CardDescription>
          输入 2 分钟剧情概要。你可以先保存草稿，再执行解析，自动生成 scenes、shots 和
          GenerationTask。
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form className="space-y-4" onSubmit={handleSave}>
          <textarea
            value={story}
            onChange={(event) => setStory(event.target.value)}
            placeholder="输入剧情概要..."
            className="min-h-48 w-full rounded-3xl border border-slate-200 bg-white px-5 py-4 text-sm leading-7 outline-none transition focus:border-slate-950"
            required
          />

          {warnings.length > 0 ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {warnings.map((warning) => (
                <p key={warning}>{warning}</p>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="secondary" disabled={submitting !== null}>
              {submitting === "save" ? "Saving..." : "Save Story Draft"}
            </Button>
            <Button
              type="button"
              onClick={() => void handleParse()}
              disabled={submitting !== null || story.trim().length < 1}
            >
              {submitting === "parse" ? "Parsing..." : "Parse Into Scenes & Shots"}
            </Button>
            {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
