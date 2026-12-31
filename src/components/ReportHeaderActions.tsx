"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Printer,
} from "lucide-react";
import type { AuditRecord } from "@/lib/types";
import { formatCls, formatMs } from "@/lib/metrics";
import { RerunAuditButton } from "./RerunAuditButton";

interface ReportHeaderActionsProps {
  audit: AuditRecord;
  canWrite?: boolean;
}

function buildMarkdownReport(audit: AuditRecord): string {
  const seo = audit.meta.seoReport;
  const tagGaps = (seo?.tagCoverage ?? [])
    .filter((t) => t.missingPages.length > 0)
    .map((t) => `- **${t.tag}**: missing on ${t.missingPages.join(", ")}`)
    .join("\n");

  const kwGaps = (seo?.keywordCoverage ?? [])
    .filter((k) => k.missingOnPages.length > 0 || k.missingInH1Pages.length > 0)
    .map(
      (k) =>
        `- **"${k.keyword}"**: missing on [${k.missingOnPages.join(", ") || "none"}], missing in H1 [${k.missingInH1Pages.join(", ") || "none"}]`
    )
    .join("\n");

  return `# PulseMetrics Audit Report — ${audit.hostname}

- **URL:** ${audit.url}
- **Audited At:** ${audit.createdAt}

## Scores
| Category | Score |
| --- | --- |
| Mobile Performance | ${audit.mobileScore}/100 |
| Desktop Performance | ${audit.desktopScore}/100 |
| SEO | ${audit.seoScore}/100 |
| Accessibility | ${audit.accessibilityScore}/100 |
| Best Practices | ${audit.bestPracticesScore}/100 |

## Core Web Vitals (Mobile)
- **LCP:** ${formatMs(audit.lcpMs)}
- **CLS:** ${formatCls(audit.cls)}
- **FCP:** ${formatMs(audit.fcpMs)}
- **INP:** ${formatMs(audit.inpMs)}
- **TTFB:** ${formatMs(audit.ttfbMs)}

## Missing SEO & Social Tags
${tagGaps || "All checked tags present."}

## Keyword Coverage Gaps
${kwGaps || "No keyword gaps detected."}
`;
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ReportHeaderActions({ audit, canWrite = false }: ReportHeaderActionsProps) {
  const [copied, setCopied] = useState(false);
  const ogUrl = `/api/og?id=${encodeURIComponent(audit.id)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  };

  return (
    <div className="print:hidden flex flex-wrap items-center gap-2">
      {canWrite && (
        <RerunAuditButton
          url={audit.url}
          keywords={audit.meta.seoReport?.trackedKeywords}
        />
      )}

      <button
        type="button"
        onClick={handleCopyLink}
        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-zinc-400" />
            <span>Copy Link</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() =>
          downloadBlob(
            `pulsemetrics-${audit.hostname}.md`,
            buildMarkdownReport(audit),
            "text/markdown;charset=utf-8"
          )
        }
        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white"
      >
        <Download className="h-3.5 w-3.5 text-cyan-400" />
        <span>.MD</span>
      </button>

      <button
        type="button"
        onClick={() =>
          downloadBlob(
            `pulsemetrics-${audit.hostname}.json`,
            JSON.stringify(audit, null, 2),
            "application/json;charset=utf-8"
          )
        }
        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white"
      >
        <Download className="h-3.5 w-3.5 text-violet-400" />
        <span>.JSON</span>
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white"
      >
        <Printer className="h-3.5 w-3.5 text-zinc-400" />
        <span>PDF</span>
      </button>

      <a
        href={ogUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-800/80 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-zinc-800"
      >
        <ImageIcon className="h-3.5 w-3.5 text-emerald-400" />
        OG Card
      </a>
    </div>
  );
}
