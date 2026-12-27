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
import type { AuditRecord } from "@/lib/types";

const emptySubscribe = () => () => {};

export function CompareCharts({
  auditA,
  auditB,
}: {
  auditA: AuditRecord;
  auditB: AuditRecord;
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const data = [
    {
      metric: "Mobile Perf",
      [auditA.hostname]: auditA.mobileScore,
      [auditB.hostname]: auditB.mobileScore,
    },
    {
      metric: "Desktop Perf",
      [auditA.hostname]: auditA.desktopScore,
      [auditB.hostname]: auditB.desktopScore,
    },
    {
      metric: "SEO",
      [auditA.hostname]: auditA.seoScore,
      [auditB.hostname]: auditB.seoScore,
    },
    {
      metric: "Accessibility",
      [auditA.hostname]: auditA.accessibilityScore,
      [auditB.hostname]: auditB.accessibilityScore,
    },
    {
      metric: "Best Practices",
      [auditA.hostname]: auditA.bestPracticesScore,
      [auditB.hostname]: auditB.bestPracticesScore,
    },
  ];

  return (
    <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
      <h2 className="mb-4 text-sm font-semibold text-zinc-100">
        Head-to-Head Category Scores
      </h2>
      <div className="h-72 w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis
                dataKey="metric"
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
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar
                dataKey={auditA.hostname}
                fill="#10b981"
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
              />
              <Bar
                dataKey={auditB.hostname}
                fill="#06b6d4"
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-xl bg-zinc-800/40" />
        )}
      </div>
    </div>
  );
}
