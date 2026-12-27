"use client";

import { useSyncExternalStore } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import type { AuditRecord } from "@/lib/types";
import { formatMs } from "@/lib/metrics";

interface HistoricalTrendCardProps {
  currentAudit: AuditRecord;
  history: AuditRecord[];
}

const emptySubscribe = () => () => {};

function DeltaBadge({
  label,
  diff,
  unit = "",
  lowerIsBetter = false,
}: {
  label: string;
  diff: number | null;
  unit?: string;
  lowerIsBetter?: boolean;
}) {
  if (diff === null) return null;
  const isNeutral = diff === 0;
  const isImproved = lowerIsBetter ? diff < 0 : diff > 0;
  const sign = diff > 0 ? "+" : "";

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3 py-2">
      <div className="text-[11px] text-zinc-500">{label}</div>
      <div
        className={`mt-0.5 font-mono text-xs font-semibold ${
          isNeutral
            ? "text-zinc-400"
            : isImproved
              ? "text-emerald-400"
              : "text-rose-400"
        }`}
      >
        {isNeutral ? "No change" : `${sign}${Math.round(diff)}${unit}`}
      </div>
    </div>
  );
}

export function HistoricalTrendCard({
  currentAudit,
  history,
}: HistoricalTrendCardProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (history.length < 2) {
    return null;
  }

  const currentIdx = history.findIndex((h) => h.id === currentAudit.id);
  const previousAudit =
    currentIdx > 0 ? history[currentIdx - 1] : history[history.length - 2];

  const chartData = history.map((item) => ({
    date: new Date(item.createdAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    Mobile: item.mobileScore,
    Desktop: item.desktopScore,
    SEO: item.seoScore,
  }));

  const lcpDiff =
    currentAudit.lcpMs !== null && previousAudit?.lcpMs !== null
      ? currentAudit.lcpMs - previousAudit.lcpMs
      : null;

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5 space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-400" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Historical Trend &amp; Before/After Diff ({currentAudit.hostname})
            </h2>
            <p className="text-xs text-zinc-500">
              Comparing {history.length} saved runs over time
            </p>
          </div>
        </div>
      </div>

      {previousAudit && previousAudit.id !== currentAudit.id && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <DeltaBadge
            label="Mobile vs Previous"
            diff={currentAudit.mobileScore - previousAudit.mobileScore}
            unit=" pts"
          />
          <DeltaBadge
            label="Desktop vs Previous"
            diff={currentAudit.desktopScore - previousAudit.desktopScore}
            unit=" pts"
          />
          <DeltaBadge
            label="SEO vs Previous"
            diff={currentAudit.seoScore - previousAudit.seoScore}
            unit=" pts"
          />
          <DeltaBadge
            label={`LCP (${formatMs(currentAudit.lcpMs)})`}
            diff={lcpDiff}
            unit="ms"
            lowerIsBetter
          />
        </div>
      )}

      <div className="h-64 w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis
                dataKey="date"
                stroke="#71717a"
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
              />
              <YAxis
                domain={[0, 100]}
                stroke="#71717a"
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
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
              <Line
                type="monotone"
                dataKey="Mobile"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="Desktop"
                stroke="#06b6d4"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="SEO"
                stroke="#a78bfa"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-xl bg-zinc-800/40" />
        )}
      </div>
    </section>
  );
}
