"use client";

import { useState } from "react";
import { Monitor, Smartphone, Wrench, Zap } from "lucide-react";
import { formatBytes } from "@/lib/metrics";
import type { Strategy, StrategyAudit } from "@/lib/types";

interface OpportunitiesListProps {
  mobile: StrategyAudit;
  desktop: StrategyAudit;
}

const IMPACT_STYLES = {
  high: "border-rose-500/30 bg-rose-500/10 text-rose-400",
  medium: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  low: "border-zinc-700 bg-zinc-800 text-zinc-300",
};

export function OpportunitiesList({ mobile, desktop }: OpportunitiesListProps) {
  const [strategy, setStrategy] = useState<Strategy>("mobile");
  const active = strategy === "mobile" ? mobile : desktop;

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
      <div className="flex flex-col gap-3 border-b border-zinc-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10 text-amber-400">
            <Wrench className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              Actionable Optimization Fixes
            </h2>
            <p className="text-xs text-zinc-500">
              Prioritized Lighthouse opportunities &amp; runtime diagnostics
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
          <button
            type="button"
            onClick={() => setStrategy("mobile")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              strategy === "mobile"
                ? "bg-zinc-800 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Mobile ({mobile.opportunities.length})
          </button>
          <button
            type="button"
            onClick={() => setStrategy("desktop")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              strategy === "desktop"
                ? "bg-zinc-800 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            Desktop ({desktop.opportunities.length})
          </button>
        </div>
      </div>

      {active.opportunities.length === 0 ? (
        <div className="py-8 text-center text-sm text-zinc-400">
          No major optimization bottlenecks detected for {strategy}.
        </div>
      ) : (
        <div className="mt-4 divide-y divide-zinc-800/70">
          {active.opportunities.map((opp) => (
            <div
              key={opp.id}
              className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1 pr-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      IMPACT_STYLES[opp.impact]
                    }`}
                  >
                    {opp.impact}
                  </span>
                  <h3 className="text-sm font-medium text-zinc-100">
                    {opp.title}
                  </h3>
                </div>
                {opp.description && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
                    {opp.description}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                {opp.savingsMs ? (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-400">
                    <Zap className="h-3 w-3" />-{opp.savingsMs}ms
                  </span>
                ) : null}
                {opp.savingsBytes ? (
                  <span className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 font-mono text-xs text-cyan-400">
                    -{formatBytes(opp.savingsBytes)}
                  </span>
                ) : null}
                {!opp.savingsMs && !opp.savingsBytes && opp.displayValue ? (
                  <span className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 font-mono text-xs text-zinc-300">
                    {opp.displayValue}
                  </span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      {active.diagnostics.length > 0 && (
        <div className="mt-5 border-t border-zinc-800 pt-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Diagnostics ({strategy})
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {active.diagnostics.map((diag) => (
              <div
                key={diag.id}
                className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3.5 py-2.5"
              >
                <div className="text-xs text-zinc-400">{diag.title}</div>
                <div className="mt-1 font-mono text-xs font-medium text-zinc-100">
                  {diag.displayValue ?? "Passed"}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
