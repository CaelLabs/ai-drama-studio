"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NAV_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl gap-6 px-4 py-5 lg:px-6 lg:py-6">
        <aside className="panel surface-shadow sticky top-6 hidden h-[calc(100vh-3rem)] w-72 flex-col justify-between rounded-[28px] border border-white/60 px-6 py-6 lg:flex">
          <div className="space-y-8">
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.28em] text-slate-500">
                AI Drama Studio
              </p>
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
                  短剧生成编排台
                </h1>
                <p className="text-sm leading-6 text-slate-600">
                  从剧情解析、镜头任务、素材轮询到时间线导出，全部在一个工作台完成。
                </p>
              </div>
            </div>

            <nav className="space-y-2">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === item.href
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between rounded-2xl px-4 py-3 text-sm transition",
                      active
                        ? "bg-slate-950 text-white"
                        : "text-slate-700 hover:bg-white/70",
                    )}
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-[11px] text-inherit/70">
                      {item.href}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-slate-500">
              Runtime
            </p>
            <p className="mt-2 text-sm text-slate-700">
              Mock provider is enabled by default. Queue and ffmpeg adapters are isolated for later replacement.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="panel surface-shadow flex flex-col gap-4 rounded-[28px] border border-white/60 px-5 py-4 lg:hidden">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-slate-500">
                AI Drama Studio
              </p>
              <h1 className="mt-2 text-xl font-semibold text-slate-950">
                短剧生成编排台
              </h1>
            </div>

            <nav className="grid grid-cols-3 gap-2">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === item.href
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "rounded-2xl px-3 py-2 text-center text-sm transition",
                      active
                        ? "bg-slate-950 text-white"
                        : "bg-white/70 text-slate-700",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
