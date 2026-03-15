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

export function CharacterUploadForm({
  projectId,
}: {
  projectId: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [profileSummary, setProfileSummary] = useState("");
  const [visualDescription, setVisualDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("bio", bio);
      formData.append("profileSummary", profileSummary);
      formData.append("visualDescription", visualDescription);
      if (file) {
        formData.append("referenceImage", file);
      }

      const response = await fetch(`/api/projects/${projectId}/characters`, {
        method: "POST",
        body: formData,
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to create character.");
      }

      setName("");
      setBio("");
      setProfileSummary("");
      setVisualDescription("");
      setFile(null);
      setMessage(
        payload.warning ?? "Character saved. It can now be bound into shot prompts.",
      );

      startTransition(() => {
        router.refresh();
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Unknown error.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Character Reference</CardTitle>
        <CardDescription>
          添加角色资料、profile summary 和参考图。没有参考图也能生成，但角色一致性会更弱。
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-800" htmlFor="character-name">
              Name
            </label>
            <input
              id="character-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="林夏"
              className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-slate-950"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-800" htmlFor="character-bio">
              Bio
            </label>
            <textarea
              id="character-bio"
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="角色在剧情中的职责和基础性格。"
              className="min-h-24 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-950"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-800" htmlFor="character-profile">
              Profile summary
            </label>
            <textarea
              id="character-profile"
              value={profileSummary}
              onChange={(event) => setProfileSummary(event.target.value)}
              placeholder="例如：年轻快递员，冷静但执拗，遇到真相时会强行推进事件。"
              className="min-h-24 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-950"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-800" htmlFor="character-visual">
              Visual description
            </label>
            <input
              id="character-visual"
              value={visualDescription}
              onChange={(event) => setVisualDescription(event.target.value)}
              placeholder="wet black jacket, messenger bag, determined gaze"
              className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-slate-950"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-800" htmlFor="character-image">
              Reference image
            </label>
            <input
              id="character-image"
              type="file"
              accept="image/*"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-2xl file:border-0 file:bg-slate-950 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white"
            />
          </div>

          {message ? <p className="text-sm text-amber-700">{message}</p> : null}
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}

          <Button type="submit" disabled={submitting || name.trim().length < 1}>
            {submitting ? "Saving..." : "Add Character"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
