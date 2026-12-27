"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  CopyCheck,
  FileSearch,
  Tags,
} from "lucide-react";
import type { SeoSiteReport } from "@/lib/types";

interface SeoReportSectionProps {
  report: SeoSiteReport;
}

export function SeoReportSection({ report }: SeoReportSectionProps) {
  const [openTags, setOpenTags] = useState<Record<string, boolean>>({});
  const [dupExpanded, setDupExpanded] = useState(false);
  const [pagesExpanded, setPagesExpanded] = useState(false);

  const duplicateTitles = report.duplicateTitles ?? [];
  const duplicateDescriptions = report.duplicateDescriptions ?? [];
  const totalDuplicates =
    duplicateTitles.length + duplicateDescriptions.length;

  const tagsWithMissing = report.tagCoverage.filter(
    (t) => t.missingPages.length > 0
  );

  const toggleTag = (tag: string) =>
    setOpenTags((prev) => ({ ...prev, [tag]: !prev[tag] }));

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/25 bg-cyan-500/10 text-cyan-400">
            <FileSearch className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              Site-Wide SEO &amp; Tag Coverage Report
            </h2>
            <p className="text-xs text-zinc-500">
              Crawled {report.pagesCrawled} page
              {report.pagesCrawled === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-zinc-300">
            {report.pagesCrawled} Pages
          </span>
          <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-300">
            {tagsWithMissing.length} Tag Gaps
          </span>
        </div>
      </div>

      {report.spaDetected && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <span className="font-semibold">Client-Side SPA Detected:</span>{" "}
            This site serves an empty root HTML shell with no server-rendered{" "}
            <code className="rounded bg-zinc-900 px-1 py-0.5 font-mono text-[11px]">
              &lt;a&gt;
            </code>{" "}
            links or{" "}
            <code className="rounded bg-zinc-900 px-1 py-0.5 font-mono text-[11px]">
              /sitemap.xml
            </code>
            . Routes below were discovered from the client JS bundle—without
            SSR/SSG, crawlers see the same static HTML shell on every route.
          </div>
        </div>
      )}

      {/* Tag-by-Tag Missing Pages Accordion */}
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        <div className="mb-4 flex items-center gap-2">
          <Tags className="h-4 w-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-zinc-100">
            SEO &amp; Social Tags — Missing Pages Breakdown
          </h3>
        </div>

        <div className="divide-y divide-zinc-800/70 rounded-xl border border-zinc-800/80 bg-zinc-950/60">
          {report.tagCoverage.map((item) => {
            const allGood = item.missingPages.length === 0;
            const isOpen = Boolean(openTags[item.tag]);

            return (
              <div key={item.tag}>
                <button
                  type="button"
                  disabled={allGood}
                  onClick={() => toggleTag(item.tag)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-900/60 disabled:cursor-default disabled:hover:bg-transparent"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {allGood ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                    )}
                    <div className="truncate">
                      <span className="font-mono text-xs font-semibold text-zinc-100">
                        {item.tag}
                      </span>
                      <span className="ml-2 text-xs text-zinc-500">
                        {item.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] ${
                        allGood
                          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
                          : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                      }`}
                    >
                      {allGood
                        ? `${item.presentCount}/${item.totalPages} pages`
                        : `${item.presentCount}/${item.totalPages} · ${item.missingPages.length} missing`}
                    </span>
                    {!allGood && (
                      <ChevronDown
                        className={`h-4 w-4 text-zinc-500 transition-transform ${
                          isOpen ? "rotate-180 text-zinc-200" : ""
                        }`}
                      />
                    )}
                  </div>
                </button>

                {!allGood && isOpen && (
                  <div className="border-t border-zinc-800/70 bg-zinc-950/90 px-4 py-3">
                    <p className="mb-2 text-[11px] font-medium text-zinc-400">
                      Pages missing <code className="font-mono">{item.tag}</code>:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.missingPages.map((pagePath) => (
                        <span
                          key={pagePath}
                          className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[11px] text-rose-300"
                        >
                          {pagePath}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Duplicate Title & Meta Description Detection */}
      <div className="ios-card overflow-hidden rounded-[22px]">
        <button
          type="button"
          onClick={() => setDupExpanded((prev) => !prev)}
          aria-expanded={dupExpanded}
          className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex items-center gap-2.5">
            <CopyCheck
              className={`h-4 w-4 ${
                totalDuplicates === 0 ? "text-[#30d158]" : "text-[#ff9f0a]"
              }`}
            />
            <div>
              <h3 className="text-sm font-semibold text-white">
                Duplicate Title &amp; Meta Description Detection
              </h3>
              <p className="text-xs text-zinc-400">
                {totalDuplicates === 0
                  ? "All crawled pages have unique <title> and meta[description] tags."
                  : `${duplicateTitles.length} duplicate title group(s) · ${duplicateDescriptions.length} duplicate description group(s)`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
                totalDuplicates === 0
                  ? "border-[#30d158]/30 bg-[#30d158]/15 text-[#30d158]"
                  : "border-[#ff9f0a]/30 bg-[#ff9f0a]/15 text-[#ff9f0a]"
              }`}
            >
              {totalDuplicates === 0 ? "0 Duplicates" : `${totalDuplicates} Issues`}
            </span>
            {totalDuplicates > 0 && (
              <ChevronDown
                className={`h-4 w-4 text-zinc-400 transition-transform ${
                  dupExpanded ? "rotate-180 text-white" : ""
                }`}
              />
            )}
          </div>
        </button>

        {dupExpanded && totalDuplicates > 0 && (
          <div className="space-y-4 border-t border-white/[0.08] bg-black/50 p-5">
            {duplicateTitles.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Duplicate &lt;title&gt; Tags ({duplicateTitles.length})
                </h4>
                {duplicateTitles.map((group) => (
                  <div
                    key={group.value}
                    className="space-y-2 rounded-2xl border border-white/[0.08] bg-[#1c1c1e] p-3.5"
                  >
                    <p className="text-xs font-medium text-white">
                      &ldquo;{group.value}&rdquo;
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {group.pages.map((p) => (
                        <span
                          key={p}
                          className="rounded-md border border-[#ff9f0a]/30 bg-[#ff9f0a]/15 px-2 py-0.5 font-mono text-[10px] text-[#ff9f0a]"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {duplicateDescriptions.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Duplicate meta[description] Tags ({duplicateDescriptions.length})
                </h4>
                {duplicateDescriptions.map((group) => (
                  <div
                    key={group.value}
                    className="space-y-2 rounded-2xl border border-white/[0.08] bg-[#1c1c1e] p-3.5"
                  >
                    <p className="text-xs text-zinc-200">
                      &ldquo;{group.value}&rdquo;
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {group.pages.map((p) => (
                        <span
                          key={p}
                          className="rounded-md border border-[#ff9f0a]/30 bg-[#ff9f0a]/15 px-2 py-0.5 font-mono text-[10px] text-[#ff9f0a]"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Collapsible Crawled Pages Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/60">
        <button
          type="button"
          onClick={() => setPagesExpanded((prev) => !prev)}
          aria-expanded={pagesExpanded}
          className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-zinc-900/80"
        >
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              Crawled Pages Breakdown ({report.pages.length})
            </h3>
            <p className="text-xs text-zinc-500">
              Per-page HTTP status, title, H1, and missing tags
            </p>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
              pagesExpanded ? "rotate-180 text-zinc-100" : ""
            }`}
          />
        </button>

        {pagesExpanded && (
          <div className="overflow-x-auto border-t border-zinc-800">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-950/60 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Page Path</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Title / H1</th>
                  <th className="px-4 py-3">Missing Tags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {report.pages.map((p) => (
                  <tr key={p.url} className="align-top hover:bg-zinc-900/80">
                    <td className="px-4 py-3 font-mono text-zinc-200">
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-emerald-400 hover:underline"
                      >
                        {p.path}
                      </a>
                    </td>
                    <td className="px-4 py-3 font-mono text-zinc-400">
                      {p.statusCode || "N/A"}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-zinc-300">
                      <div className="truncate font-medium">
                        {p.title ?? (
                          <span className="text-rose-400">No title</span>
                        )}
                      </div>
                      <div className="truncate text-[11px] text-zinc-500">
                        H1:{" "}
                        {p.h1Text ?? (
                          <span className="text-amber-400">Missing H1</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {p.missingTags.length === 0 ? (
                        <span className="text-emerald-400">All tags present</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {p.missingTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
