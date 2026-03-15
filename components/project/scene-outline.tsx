import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function SceneOutline({
  scenes,
  shots,
}: {
  scenes: Array<{
    id: string;
    order: number;
    title: string;
    summary: string;
    environmentSummary: string;
    shotCount: number;
  }>;
  shots: Array<{
    id: string;
    sceneId: string;
    title: string;
    durationSec: number;
    status: string;
  }>;
}) {
  if (scenes.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Scenes & Shots</CardTitle>
          <CardDescription>
            输入剧情并点击解析后，这里会生成场景拆分和镜头摘要。
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Scenes & Shots</CardTitle>
        <CardDescription>
          解析结果已经按 scene 和 shot 建好结构，后续任务页可直接执行生成。
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {scenes.map((scene) => {
          const relatedShots = shots.filter((shot) => shot.sceneId === scene.id);

          return (
            <div
              key={scene.id}
              className="rounded-3xl border border-slate-200/80 bg-white/70 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
                    Scene {scene.order}
                  </p>
                  <h3 className="mt-2 text-base font-semibold text-slate-950">
                    {scene.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {scene.summary}
                  </p>
                </div>
                <Badge className="border-slate-300 bg-slate-100 text-slate-700">
                  {scene.shotCount} shots
                </Badge>
              </div>

              <p className="mt-3 text-sm text-slate-500">{scene.environmentSummary}</p>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {relatedShots.map((shot) => (
                  <div
                    key={shot.id}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-slate-900">{shot.title}</p>
                      <span className="font-mono text-xs text-slate-500">
                        {shot.durationSec}s
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500">
                      {shot.status}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
