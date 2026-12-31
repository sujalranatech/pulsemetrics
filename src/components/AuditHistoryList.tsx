import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRight, Clock, Trash2 } from "lucide-react";
import { listAudits } from "@/lib/db";
import { formatCls, formatMs, getScoreTone } from "@/lib/metrics";
import { deleteAuditAction } from "@/app/actions";
import { RerunAuditButton } from "./RerunAuditButton";
import { canUseInteractiveWrites } from "@/lib/write-access";
import { currentAuditScope } from "@/lib/visitor-session";
import {
  ProjectHistoryDrawer,
  type HistorySnapshot,
} from "./ProjectHistoryDrawer";

export async function AuditHistoryList() {
  await connection();
  const { audits: rawAudits, backend } = await listAudits(60, await currentAuditScope());
  const canWrite = canUseInteractiveWrites();

  const groupedByHost = new Map<string, HistorySnapshot[]>();
  for (const item of rawAudits) {
    const key = item.hostname.toLowerCase();
    const list = groupedByHost.get(key) ?? [];
    list.push({
      id: item.id,
      mobileScore: item.mobileScore,
      desktopScore: item.desktopScore,
      seoScore: item.seoScore,
      createdAt: item.createdAt,
    });
    groupedByHost.set(key, list);
  }

  const seenHosts = new Set<string>();
  const audits = rawAudits
    .filter((item) => {
      const key = item.hostname.toLowerCase();
      if (seenHosts.has(key)) return false;
      seenHosts.add(key);
      return true;
    })
    .slice(0, 15);

  return (
    <section id="history" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">
            Your Audit History
          </h2>
          <p className="text-xs text-zinc-500">
            Persisted in{" "}
            {backend === "prisma"
              ? "PostgreSQL via Prisma"
              : "local JSON store (.pulsemetrics-data/audits.json)"}
          </p>
        </div>
        <span className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-400">
          {audits.length} saved
        </span>
      </div>

      {audits.length === 0 ? (
        <div className="ios-card rounded-[22px] px-6 py-12 text-center">
          <Clock className="mx-auto h-8 w-8 text-zinc-500" />
          <p className="mt-3 text-sm font-semibold text-white">
            No audits recorded yet
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Enter a URL above to run your own Lighthouse &amp; SEO audit.
          </p>
        </div>
      ) : (
        <div className="ios-card overflow-hidden rounded-[22px]">
          <div className="divide-y divide-white/[0.08]">
            {audits.map((item) => {
              const mobileTone = getScoreTone(item.mobileScore);
              const desktopTone = getScoreTone(item.desktopScore);
              const seoTone = getScoreTone(item.seoScore);

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <Link
                      href={`/audits/${item.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-100 hover:text-emerald-400"
                    >
                      <span className="truncate">{item.hostname}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    </Link>
                    <p className="truncate font-mono text-xs text-zinc-500">
                      {item.url}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-zinc-400">
                      <span>LCP {formatMs(item.lcpMs)}</span>
                      <span>CLS {formatCls(item.cls)}</span>
                      <span>TTFB {formatMs(item.ttfbMs)}</span>
                      <span className="text-zinc-600">
                        {new Date(item.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-lg border px-2 py-1 font-mono text-xs font-semibold ${mobileTone.bg} ${mobileTone.border} ${mobileTone.text}`}
                        title="Mobile Performance"
                      >
                        M {item.mobileScore}
                      </span>
                      <span
                        className={`rounded-lg border px-2 py-1 font-mono text-xs font-semibold ${desktopTone.bg} ${desktopTone.border} ${desktopTone.text}`}
                        title="Desktop Performance"
                      >
                        D {item.desktopScore}
                      </span>
                      <span
                        className={`rounded-lg border px-2 py-1 font-mono text-xs font-semibold ${seoTone.bg} ${seoTone.border} ${seoTone.text}`}
                        title="SEO Score"
                      >
                        SEO {item.seoScore}
                      </span>
                    </div>

                    <ProjectHistoryDrawer
                      hostname={item.hostname}
                      snapshots={
                        groupedByHost.get(item.hostname.toLowerCase()) ?? []
                      }
                    />

                    <RerunAuditButton
                      url={item.url}
                      keywords={item.meta.seoReport?.trackedKeywords}
                      compact
                    />
                    {canWrite && (
                    <form action={deleteAuditAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <button
                        type="submit"
                        aria-label={`Delete audit for ${item.hostname}`}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-zinc-500 transition-colors hover:border-rose-500/30 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
