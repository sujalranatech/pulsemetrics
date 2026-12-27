"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, GitCompare, History, X } from "lucide-react";
import { getScoreTone } from "@/lib/metrics";

export interface HistorySnapshot {
  id: string;
  mobileScore: number;
  desktopScore: number;
  seoScore: number;
  createdAt: string;
}

interface ProjectHistoryDrawerProps {
  hostname: string;
  snapshots: HistorySnapshot[];
  currentAuditId?: string;
}

export function ProjectHistoryDrawer({
  hostname,
  snapshots,
  currentAuditId,
}: ProjectHistoryDrawerProps) {
  const [open, setOpen] = useState(false);

  if (snapshots.length <= 1) {
    return null;
  }

  const latest = snapshots[0];
  const previous = snapshots[1];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#2c2c2e] px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-[#3a3a3c]"
      >
        <History className="h-3 w-3 text-[#64d2ff]" />
        <span>{snapshots.length} runs</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
          onClick={() => setOpen(false)}
        >
          <div
            className="ios-card w-full max-w-lg overflow-hidden rounded-[24px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {hostname} — Run History
                </h3>
                <p className="text-xs text-zinc-400">
                  {snapshots.length} saved snapshots
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close history modal"
                className="rounded-full bg-[#2c2c2e] p-1.5 text-zinc-300 hover:bg-[#3a3a3c] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {latest && previous && (
              <div className="mt-3.5">
                <Link
                  href={`/compare?a=${previous.id}&b=${latest.id}`}
                  onClick={() => setOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0a84ff]/15 px-4 py-2 text-xs font-semibold text-[#0a84ff] transition-colors hover:bg-[#0a84ff]/25"
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  Compare Latest vs. Previous Run
                </Link>
              </div>
            )}

            <div className="mt-3.5 max-h-80 divide-y divide-white/[0.08] overflow-y-auto rounded-[18px] border border-white/[0.08] bg-black/45">
              {snapshots.map((snap, index) => {
                const mobileTone = getScoreTone(snap.mobileScore);
                const isCurrent = snap.id === currentAuditId;
                return (
                  <Link
                    key={snap.id}
                    href={`/audits/${snap.id}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-xs transition-colors hover:bg-white/[0.04]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white">
                          {new Date(snap.createdAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {index === 0 && (
                          <span className="rounded-full bg-[#30d158]/15 px-2 py-0.5 text-[10px] font-semibold text-[#30d158]">
                            Latest
                          </span>
                        )}
                        {isCurrent && (
                          <span className="rounded-full bg-[#0a84ff]/15 px-2 py-0.5 text-[10px] font-semibold text-[#0a84ff]">
                            Viewing
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 font-mono">
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[11px] ${mobileTone.bg} ${mobileTone.border} ${mobileTone.text}`}
                      >
                        M {snap.mobileScore}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        D {snap.desktopScore}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        SEO {snap.seoScore}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
