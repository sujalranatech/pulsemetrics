"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import type { AuditRecord } from "@/lib/types";
import { ScoreGauge } from "./ScoreGauge";
import { CoreWebVitalsGrid } from "./CoreWebVitalsGrid";
import { ChartsPanel } from "./ChartsPanel";
import { OpportunitiesList } from "./OpportunitiesList";
import { MetaPreviewCard } from "./MetaPreviewCard";
import { SeoReportSection } from "./SeoReportSection";
import { ReportHeaderActions } from "./ReportHeaderActions";
import { SolutionPromptsAccordion } from "./SolutionPromptsAccordion";
import { SecurityAndCrawlCard } from "./SecurityAndCrawlCard";
import { HistoricalTrendCard } from "./HistoricalTrendCard";
import { AeoGeoCard } from "./AeoGeoCard";
import { ProjectHistoryDrawer } from "./ProjectHistoryDrawer";
import { SeoFilesGeneratorCard } from "./SeoFilesGeneratorCard";

interface AuditReportViewProps {
  audit: AuditRecord;
  history?: AuditRecord[];
  isLiveStream?: boolean;
  canWrite?: boolean;
}

type ReportTab =
  | "all"
  | "vitals"
  | "fixes"
  | "meta"
  | "seo"
  | "aeo"
  | "security";

const TABS: Array<{ id: ReportTab; label: string }> = [
  { id: "all", label: "Overview (All)" },
  { id: "vitals", label: "Vitals & Trends" },
  { id: "fixes", label: "Optimization Fixes" },
  { id: "meta", label: "Meta & OG Card" },
  { id: "seo", label: "SEO & Duplicates" },
  { id: "aeo", label: "AEO / GEO" },
  { id: "security", label: "Security & Links" },
];

export function AuditReportView({
  audit,
  history = [],
  isLiveStream = false,
  canWrite = false,
}: AuditReportViewProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>("all");

  const formattedDate = new Date(audit.createdAt).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const showVitals = activeTab === "all" || activeTab === "vitals";
  const showFixes = activeTab === "all" || activeTab === "fixes";
  const showMeta = activeTab === "all" || activeTab === "meta";
  const showSeo = activeTab === "all" || activeTab === "seo";
  const showAeo = activeTab === "all" || activeTab === "aeo";
  const showSecurity = activeTab === "all" || activeTab === "security";

  return (
    <div className="space-y-7">
      <div className="ios-card flex flex-col gap-4 rounded-[24px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#2c2c2e] px-3 py-1 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#3a3a3c]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Link>
            {isLiveStream && (
              <span className="rounded-full border border-[#64d2ff]/30 bg-[#64d2ff]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#64d2ff]">
                Streamed Live
              </span>
            )}
            {audit.isSimulatedLighthouse && (
              <span className="rounded-full border border-[#ff9f0a]/30 bg-[#ff9f0a]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#ff9f0a]">
                Demo Lighthouse · Live Meta
              </span>
            )}
            <span className="text-xs text-zinc-400">{formattedDate}</span>
            <ProjectHistoryDrawer
              hostname={audit.hostname}
              snapshots={[...history].reverse()}
              currentAuditId={audit.id}
            />
          </div>

          <h1 className="truncate text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {audit.hostname}
          </h1>
          <a
            href={audit.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1.5 truncate text-xs font-medium text-[#0a84ff] hover:underline"
          >
            <span className="truncate">{audit.url}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </div>

        <ReportHeaderActions audit={audit} canWrite={canWrite} />
      </div>

      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <ScoreGauge label="Mobile Performance" score={audit.mobileScore} />
        <ScoreGauge label="Desktop Performance" score={audit.desktopScore} />
        <ScoreGauge label="SEO" score={audit.seoScore} />
        <ScoreGauge label="Accessibility" score={audit.accessibilityScore} />
        <ScoreGauge label="Best Practices" score={audit.bestPracticesScore} />
      </section>

      {/* iOS Segmented Control */}
      <div className="print:hidden flex flex-wrap items-center gap-1 rounded-2xl border border-white/[0.08] bg-[#1c1c1e] p-1">
        {TABS.map((tab) => {
          if (tab.id === "seo" && !audit.meta.seoReport) return null;
          if (tab.id === "aeo" && !audit.meta.seoReport?.aeoGeo) return null;
          if (tab.id === "security" && !audit.meta.seoReport?.crawlHealth)
            return null;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                isActive
                  ? "bg-[#3a3a3c] text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {showVitals && (
        <div className="space-y-7">
          <CoreWebVitalsGrid mobile={audit.mobile} desktop={audit.desktop} />
          <ChartsPanel mobile={audit.mobile} desktop={audit.desktop} />
          <HistoricalTrendCard currentAudit={audit} history={history} />
        </div>
      )}

      {showFixes && (
        <OpportunitiesList mobile={audit.mobile} desktop={audit.desktop} />
      )}

      {showMeta && (
        <MetaPreviewCard meta={audit.meta} hostname={audit.hostname} />
      )}

      {showSeo && audit.meta.seoReport && (
        <SeoReportSection report={audit.meta.seoReport} />
      )}

      {showAeo && audit.meta.seoReport?.aeoGeo && (
        <div className="space-y-7">
          <AeoGeoCard report={audit.meta.seoReport.aeoGeo} />
          <SeoFilesGeneratorCard audit={audit} />
        </div>
      )}

      {showSecurity && audit.meta.seoReport?.crawlHealth && (
        <SecurityAndCrawlCard health={audit.meta.seoReport.crawlHealth} />
      )}

      <SolutionPromptsAccordion audit={audit} />
    </div>
  );
}
