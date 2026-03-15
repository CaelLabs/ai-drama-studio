import Link from "next/link";
import { notFound } from "next/navigation";

import { TimelineExportPanel } from "@/components/timeline/timeline-export-panel";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getProjectExportData } from "@/lib/repositories/project-repository";

export const dynamic = "force-dynamic";

export default async function ProjectExportPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = await getProjectExportData(projectId);

  if (!project) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <Card className="panel-strong">
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">
              Export Timeline
            </p>
            <CardTitle className="mt-3 text-3xl">{project.title}</CardTitle>
            <CardDescription className="mt-3">
              片段按 shot 顺序排列。点击导出后，系统会尝试走 ffmpeg；如果本地不可用，则回退为 mock manifest。
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href={`/projects/${project.id}`}>
              <Button variant="secondary">Back to Project</Button>
            </Link>
            <Link href={`/projects/${project.id}/shots`}>
              <Button variant="secondary">Back to Tasks</Button>
            </Link>
          </div>
        </CardHeader>
      </Card>

      {project.warnings.length > 0 ? (
        <div className="rounded-[28px] border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
          {project.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      ) : null}

      <TimelineExportPanel
        projectId={project.id}
        shots={project.shots}
        exportJobs={project.exportJobs}
      />
    </div>
  );
}
