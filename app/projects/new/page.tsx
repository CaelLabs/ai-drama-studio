import { CreateProjectForm } from "@/components/forms/create-project-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function NewProjectPage() {
  return (
    <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
      <CreateProjectForm />

      <Card>
        <CardHeader>
          <CardTitle>MVP Flow</CardTitle>
          <CardDescription>
            当前项目创建后即可进入完整的本地演示流程。
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 text-sm leading-7 text-slate-600">
          <div className="rounded-2xl bg-white/75 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Step 1
            </p>
            <p className="mt-2">新建项目并保存剧情草稿。</p>
          </div>
          <div className="rounded-2xl bg-white/75 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Step 2
            </p>
            <p className="mt-2">添加角色、profile summary 和参考图。</p>
          </div>
          <div className="rounded-2xl bg-white/75 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Step 3
            </p>
            <p className="mt-2">解析生成 scenes、shots 与 GenerationTask。</p>
          </div>
          <div className="rounded-2xl bg-white/75 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Step 4
            </p>
            <p className="mt-2">进入任务页轮询 mock provider，失败镜头支持单独重试。</p>
          </div>
          <div className="rounded-2xl bg-white/75 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
              Step 5
            </p>
            <p className="mt-2">进入导出页拼接时间线，得到 ffmpeg 或 mock 导出结果。</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
