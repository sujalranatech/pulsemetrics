import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Clock,
  Play,
  Trash2,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { MonitorForm } from "@/components/MonitorForm";
import { isDatabaseConfigured, listMonitors } from "@/lib/db";
import { deleteMonitorAction, runMonitorNowAction } from "@/app/actions";
import { canUseInteractiveWrites } from "@/lib/write-access";
import { ReadOnlyNotice } from "@/components/ReadOnlyNotice";

async function MonitorsList() {
  await connection();
  const canWrite = canUseInteractiveWrites();
  if (!canWrite) return <p className="rounded-2xl border border-zinc-800 p-6 text-sm text-zinc-400">Private owner monitors are not available in this public demo.</p>;
  const monitors = await listMonitors();

  if (monitors.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-12 text-center">
        <Clock className="mx-auto h-8 w-8 text-zinc-600" />
        <p className="mt-3 text-sm font-medium text-zinc-300">
          Track a live site
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Start with one of your published apps, then use Check Now for a fresh report.
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-zinc-800/70 overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/50">
      {monitors.map((m) => (
        <div
          key={m.id}
          className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-zinc-100">
                {m.hostname}
              </span>
              {m.status === "ok" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" />
                  Healthy (Score {m.lastMobileScore})
                </span>
              )}
              {m.status === "alert" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-300">
                  <AlertTriangle className="h-3 w-3" />
                  Below Threshold ({m.lastMobileScore} &lt; {m.minScore})
                </span>
              )}
              {m.status === "pending" && (
                <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[10px] text-zinc-400">
                  Pending first check
                </span>
              )}
            </div>
            <p className="truncate font-mono text-xs text-zinc-500">{m.url}</p>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-zinc-400">
              <span>Interval: {m.interval}</span>
              <span>Min Mobile Score: {m.minScore}</span>
              {m.lastCheckedAt && (
                <span>
                  Last check:{" "}
                  {new Date(m.lastCheckedAt).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {m.lastAuditId && (
              <Link
                href={`/audits/${m.lastAuditId}`}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-300 hover:text-white"
              >
                <span>Latest Report</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}

            {canWrite && (
              <>
            <form action={runMonitorNowAction}>
              <input type="hidden" name="id" value={m.id} />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
              >
                <Play className="h-3 w-3" />
                Check Now
              </button>
            </form>

            <form action={deleteMonitorAction}>
              <input type="hidden" name="id" value={m.id} />
              <button
                type="submit"
                aria-label={`Delete monitor for ${m.hostname}`}
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-500 hover:border-rose-500/30 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </form>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MonitorsPage() {
  const backend = isDatabaseConfigured() ? "prisma" : "local";

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <Navbar storageBackend={backend} />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BellRing className="h-5 w-5 text-amber-400" />
              <h1 className="text-xl font-bold text-white">
                Scheduled Monitors &amp; Alerts
              </h1>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Dashboard
            </Link>
          </div>
          {canUseInteractiveWrites() ? <MonitorForm /> : <ReadOnlyNotice />}
        </div>

        <Suspense
          fallback={
            <div className="h-40 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
          }
        >
          <MonitorsList />
        </Suspense>
      </main>
    </div>
  );
}
