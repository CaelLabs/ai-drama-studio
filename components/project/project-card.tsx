import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDuration, formatDateTime } from "@/lib/utils";

export function ProjectCard({
  project,
}: {
  project: {
    id: string;
    title: string;
    logline: string | null;
    status: string;
    shotCount: number;
    characterCount: number;
    totalDurationSec: number;
    updatedAt: string;
  };
}) {
  return (
    <Link href={`/projects/${project.id}`} className="block">
      <Card className="h-full transition hover:-translate-y-0.5 hover:border-slate-200/80 hover:bg-white/90">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-2">
            <CardTitle>{project.title}</CardTitle>
            <CardDescription className="max-w-xl">
              {project.logline || "No logline yet. Open the project and add a story beat."}
            </CardDescription>
          </div>
          <StatusBadge status={project.status} />
        </CardHeader>

        <CardContent className="grid grid-cols-2 gap-3 text-sm text-slate-600 md:grid-cols-4">
          <div className="rounded-2xl bg-white/75 p-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Shots
            </p>
            <p className="mt-2 text-base font-semibold text-slate-950">
              {project.shotCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white/75 p-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Characters
            </p>
            <p className="mt-2 text-base font-semibold text-slate-950">
              {project.characterCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white/75 p-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Duration
            </p>
            <p className="mt-2 text-base font-semibold text-slate-950">
              {formatDuration(project.totalDurationSec)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/75 p-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Updated
            </p>
            <p className="mt-2 text-base font-semibold text-slate-950">
              {formatDateTime(project.updatedAt)}
            </p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
