import Link from "next/link";
import { notFound } from "next/navigation";

import { ShotBoard } from "@/components/shot/shot-board";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getProjectShotsData } from "@/lib/repositories/project-repository";

export const dynamic = "force-dynamic";

export default async function ProjectShotsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = await getProjectShotsData(projectId);

  if (!project) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <Card className="panel-strong">
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">
              Shot Tasks
            </p>
            <CardTitle className="mt-3 text-3xl">{project.title}</CardTitle>
            <CardDescription className="mt-3">
              每个 shot 都展示时长、角色绑定、完整 prompt、任务状态与单镜头重试入口。
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href={`/projects/${project.id}`}>
              <Button variant="secondary">Back to Project</Button>
            </Link>
            <Link href={`/projects/${project.id}/export`}>
              <Button variant="secondary">Go to Export</Button>
            </Link>
          </div>
        </CardHeader>

        <CardContent className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl bg-white/80 p-4 text-sm text-slate-600">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Total shots
            </p>
            <p className="mt-2 text-xl font-semibold text-slate-950">
              {project.shots.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 p-4 text-sm text-slate-600">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Active tasks
            </p>
            <p className="mt-2 text-xl font-semibold text-slate-950">
              {
                project.shots.filter((shot) =>
                  ["queued", "generating"].includes(shot.status),
                ).length
              }
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 p-4 text-sm text-slate-600">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Successful clips
            </p>
            <p className="mt-2 text-xl font-semibold text-slate-950">
              {project.shots.filter((shot) => shot.status === "success").length}
            </p>
          </div>
        </CardContent>
      </Card>

      <ShotBoard
        projectId={project.id}
        initialShots={project.shots}
        initialWarnings={project.warnings}
      />
    </div>
  );
}
