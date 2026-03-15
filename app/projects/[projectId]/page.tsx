import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";

import { CharacterUploadForm } from "@/components/forms/character-upload-form";
import { StoryForm } from "@/components/forms/story-form";
import { SceneOutline } from "@/components/project/scene-outline";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { getProjectPageData } from "@/lib/repositories/project-repository";
import { formatDateTime, formatDuration } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = await getProjectPageData(projectId);

  if (!project) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <Card className="panel-strong">
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">
              Project Detail
            </p>
            <div>
              <CardTitle className="text-3xl">{project.title}</CardTitle>
              <CardDescription className="mt-3 max-w-3xl text-base">
                {project.logline || "No logline yet."}
              </CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={project.status} />
            <Link href={`/projects/${project.id}/shots`}>
              <Button variant="secondary">Open Tasks</Button>
            </Link>
            <Link href={`/projects/${project.id}/export`}>
              <Button variant="secondary">Open Export</Button>
            </Link>
          </div>
        </CardHeader>

        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl bg-white/80 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Duration
            </p>
            <p className="mt-2 text-base font-semibold text-slate-950">
              {formatDuration(project.totalDurationSec)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Characters
            </p>
            <p className="mt-2 text-base font-semibold text-slate-950">
              {project.characters.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Shots
            </p>
            <p className="mt-2 text-base font-semibold text-slate-950">
              {project.shots.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Updated
            </p>
            <p className="mt-2 text-base font-semibold text-slate-950">
              {formatDateTime(project.updatedAt)}
            </p>
          </div>
        </CardContent>
      </Card>

      {project.warnings.length > 0 ? (
        <div className="rounded-[28px] border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
          {project.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <StoryForm
          projectId={project.id}
          initialStory={project.storyText}
          initialWarnings={project.warnings}
        />

        <div className="space-y-4">
          <CharacterUploadForm projectId={project.id} />

          <Card>
            <CardHeader>
              <CardTitle>Characters</CardTitle>
              <CardDescription>
                当前项目中的角色资料。shot prompt 会自动拼接角色 profile summary。
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3">
              {project.characters.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300/80 bg-slate-50/80 p-4 text-sm text-slate-500">
                  No characters yet.
                </div>
              ) : null}

              {project.characters.map((character) => (
                <div
                  key={character.id}
                  className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-3"
                >
                  <Image
                    src={
                      character.referenceImages[0]?.publicUrl ??
                      "/placeholders/portrait-fallback.svg"
                    }
                    alt={character.name}
                    width={80}
                    height={80}
                    className="h-20 w-20 rounded-2xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {character.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {character.bio || "No bio"}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      {character.profileSummary || "No profile summary"}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      {character.visualDescription || "No visual description"}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <SceneOutline scenes={project.scenes} shots={project.shots} />
    </div>
  );
}
