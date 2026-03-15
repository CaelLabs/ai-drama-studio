import Link from "next/link";

import { ProjectCard } from "@/components/project/project-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { listProjects } from "@/lib/repositories/project-repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const projects = await listProjects();

  return (
    <div className="space-y-4">
      <Card className="panel-strong overflow-hidden">
        <CardHeader>
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-slate-500">
            Workspace
          </p>
          <CardTitle className="mt-3 text-3xl md:text-4xl">
            AI short-drama generation orchestrator
          </CardTitle>
          <CardDescription className="max-w-3xl text-base">
            管理剧情拆解、角色参考图、镜头任务轮询和导出时间线。默认 mock provider 可直接演示完整流程，后续可替换为真实视频模型。
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Link href="/projects/new">
            <Button>Create New Project</Button>
          </Link>
          <Link href="/settings">
            <Button variant="secondary">Provider Settings</Button>
          </Link>
        </CardContent>
      </Card>

      {projects.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No projects yet</CardTitle>
            <CardDescription>
              创建第一个项目后，即可进入剧情录入、角色上传、shot 生成与导出流程。
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
