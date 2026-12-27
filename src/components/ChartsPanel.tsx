"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { StrategyAudit } from "@/lib/types";

interface ChartsPanelProps {
  mobile: StrategyAudit;
  desktop: StrategyAudit;
}

const emptySubscribe = () => () => {};

export function ChartsPanel({ mobile, desktop }: ChartsPanelProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const categoryData = [
    {
      name: "Performance",
      Mobile: mobile.scores.performance,
      Desktop: desktop.scores.performance,
    },
    {
      name: "SEO",
      Mobile: mobile.scores.seo,
      Desktop: desktop.scores.seo,
    },
    {
      name: "Accessibility",
      Mobile: mobile.scores.accessibility,
      Desktop: desktop.scores.accessibility,
    },
    {
      name: "Best Practices",
      Mobile: mobile.scores.bestPractices,
      Desktop: desktop.scores.bestPractices,
    },
  ];

  const vitalsData = [
    {
      metric: "LCP",
      Mobile: Math.round(mobile.vitals.lcpMs ?? 0),
      Desktop: Math.round(desktop.vitals.lcpMs ?? 0),
    },
    {
      metric: "FCP",
      Mobile: Math.round(mobile.vitals.fcpMs ?? 0),
      Desktop: Math.round(desktop.vitals.fcpMs ?? 0),
    },
    {
      metric: "INP",
      Mobile: Math.round(mobile.vitals.inpMs ?? 0),
      Desktop: Math.round(desktop.vitals.inpMs ?? 0),
    },
    {
      metric: "TTFB",
      Mobile: Math.round(mobile.vitals.ttfbMs ?? 0),
      Desktop: Math.round(desktop.vitals.ttfbMs ?? 0),
    },
  ];

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              Lighthouse Category Comparison
            </h3>
            <p className="text-xs text-zinc-500">
              Mobile vs. Desktop scores (0–100)
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis
                  dataKey="name"
                  stroke="#71717a"
                  tick={{ fill: "#a1a1aa", fontSize: 12 }}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#71717a"
                  tick={{ fill: "#a1a1aa", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#09090b",
                    borderColor: "#27272a",
                    borderRadius: "12px",
                    color: "#f4f4f5",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", color: "#a1a1aa" }} />
                <Bar
                  dataKey="Mobile"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={34}
                />
                <Bar
                  dataKey="Desktop"
                  fill="#06b6d4"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={34}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-zinc-800/40" />
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              Web Vitals Timing Breakdown
            </h3>
            <p className="text-xs text-zinc-500">
              Latency comparison in milliseconds (lower is faster)
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={vitalsData}
                margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis
                  dataKey="metric"
                  stroke="#71717a"
                  tick={{ fill: "#a1a1aa", fontSize: 12 }}
                />
                <YAxis
                  stroke="#71717a"
                  tick={{ fill: "#a1a1aa", fontSize: 12 }}
                  unit="ms"
                />
                <Tooltip
                  formatter={(value) => [`${value} ms`, undefined]}
                  contentStyle={{
                    backgroundColor: "#09090b",
                    borderColor: "#27272a",
                    borderRadius: "12px",
                    color: "#f4f4f5",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", color: "#a1a1aa" }} />
                <Bar
                  dataKey="Mobile"
                  fill="#f59e0b"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={34}
                />
                <Bar
                  dataKey="Desktop"
                  fill="#8b5cf6"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={34}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-zinc-800/40" />
          )}
        </div>
      </div>
    </section>
  );
}
