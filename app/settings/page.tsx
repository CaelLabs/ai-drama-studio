import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { providerOptions } from "@/lib/providers";
import { env } from "@/lib/env";
import { SETTINGS_ENV_FIELDS } from "@/lib/constants";

export default function SettingsPage() {
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_0.95fr]">
      <Card className="panel-strong">
        <CardHeader>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">
            Settings
          </p>
          <CardTitle className="mt-3 text-3xl">Provider Configuration</CardTitle>
          <CardDescription className="mt-3">
            当前页面只提供本地 env 配置说明，不在数据库中保存密钥。
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {SETTINGS_ENV_FIELDS.map((field) => (
            <div
              key={field.key}
              className="rounded-3xl border border-slate-200/80 bg-white/80 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{field.label}</p>
                  <p className="mt-1 text-xs text-slate-500">{field.key}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500">
                  env
                </span>
              </div>

              <input
                readOnly
                value={String(
                  (env as Record<string, string | number | undefined>)[field.key] ?? "",
                )}
                className="mt-3 h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700"
              />
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {field.description}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Available Providers</CardTitle>
          <CardDescription>
            当前注册的 provider adapter 列表和默认行为。
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {providerOptions.map((provider) => (
            <div
              key={provider.key}
              className="rounded-2xl border border-slate-200/80 bg-white/80 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-900">{provider.label}</p>
                <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500">
                  {provider.key}
                </span>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {provider.key === "mock"
                  ? "Built-in demo adapter. It creates fake task handles, simulates polling, and stores JSON manifests as output assets."
                  : "Stub adapter reserved for real provider integration. Implement createGenerationTask, queryTaskStatus, and getResult in the matching file under lib/providers."}
              </p>
            </div>
          ))}

          <div className="rounded-3xl border border-dashed border-slate-300/80 bg-slate-50/80 p-4 text-sm leading-7 text-slate-600">
            推荐在本地 `.env.local` 中切换 `DEFAULT_PROVIDER`，然后在
            `lib/providers/index.ts` 的 registry 中确认新 adapter 已注册。
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
