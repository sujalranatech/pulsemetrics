"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Copy, Sparkles, Terminal } from "lucide-react";
import { formatCls, formatMs } from "@/lib/metrics";
import type { AuditRecord } from "@/lib/types";

interface SolutionPromptsAccordionProps {
  audit: AuditRecord;
}

interface SolutionPromptItem {
  id: string;
  title: string;
  badge: string;
  summary: string;
  prompt: string;
}

function buildPrompts(audit: AuditRecord): SolutionPromptItem[] {
  const seoReport = audit.meta.seoReport;
  const tagGaps = (seoReport?.tagCoverage ?? []).filter(
    (t) => t.missingPages.length > 0
  );
  const keywordGaps = (seoReport?.keywordCoverage ?? []).filter(
    (k) =>
      k.missingOnPages.length > 0 ||
      k.missingInTitlePages.length > 0 ||
      k.missingInDescPages.length > 0 ||
      k.missingInH1Pages.length > 0
  );
  const opportunities = audit.mobile.opportunities;
  const dupTitles = seoReport?.duplicateTitles ?? [];
  const dupDescs = seoReport?.duplicateDescriptions ?? [];
  const aeoGaps = (seoReport?.aeoGeo?.checks ?? []).filter((c) => !c.passed);

  const tagLines =
    tagGaps.length > 0
      ? tagGaps
          .map(
            (t) =>
              `- ${t.tag} (${t.label}): missing on ${t.missingPages.join(", ")}`
          )
          .join("\n")
      : "- No missing SEO or Open Graph tags detected.";

  const keywordLines =
    keywordGaps.length > 0
      ? keywordGaps
          .map((k) => {
            const parts: string[] = [];
            if (k.missingOnPages.length > 0)
              parts.push(`absent on [${k.missingOnPages.join(", ")}]`);
            if (k.missingInTitlePages.length > 0)
              parts.push(`missing in <title> on [${k.missingInTitlePages.join(", ")}]`);
            if (k.missingInDescPages.length > 0)
              parts.push(
                `missing in meta[description] on [${k.missingInDescPages.join(", ")}]`
              );
            if (k.missingInH1Pages.length > 0)
              parts.push(`missing in <h1> on [${k.missingInH1Pages.join(", ")}]`);
            return `- Keyword "${k.keyword}": ${parts.join("; ")}`;
          })
          .join("\n")
      : "- All tracked keywords are properly placed.";

  const perfLines =
    opportunities.length > 0
      ? opportunities
          .map(
            (o) =>
              `- [${o.impact.toUpperCase()}] ${o.title}${
                o.savingsMs ? ` (est. -${o.savingsMs}ms)` : ""
              }${o.displayValue ? ` — ${o.displayValue}` : ""}`
          )
          .join("\n")
      : "- No major Lighthouse bottlenecks flagged.";

  const spaNote = seoReport?.spaDetected
    ? `\nARCHITECTURE NOTE:\n- This site was detected as a Client-Side SPA (empty root HTML shell, no server-rendered <a> links or /sitemap.xml). Add per-route head metadata management (e.g., Next.js Metadata API or react-helmet-async), generate a /sitemap.xml and /robots.txt, and consider SSR/prerendering for key public pages.\n`
    : "";

  const aeoLines =
    aeoGaps.length > 0
      ? aeoGaps
          .map(
            (c) =>
              `- ${c.label}: ${c.detail}${c.recommendation ? ` -> ${c.recommendation}` : ""}`
          )
          .join("\n")
      : "- All AEO/GEO readiness checks passed.";

  const dupLines =
    dupTitles.length + dupDescs.length > 0
      ? [
          ...dupTitles.map(
            (d) => `- Duplicate <title> "${d.value}" on [${d.pages.join(", ")}]`
          ),
          ...dupDescs.map(
            (d) =>
              `- Duplicate meta[description] "${d.value}" on [${d.pages.join(", ")}]`
          ),
        ].join("\n")
      : "";

  const masterPrompt = `You are a senior full-stack & technical SEO engineer. Fix the SEO, metadata, keyword placement, AEO/GEO, and web performance issues found in the audit for ${audit.url} (${audit.hostname}).

CURRENT METRICS:
- Mobile Performance: ${audit.mobileScore}/100 | Desktop Performance: ${audit.desktopScore}/100
- SEO Score: ${audit.seoScore}/100 | Accessibility: ${audit.accessibilityScore}/100
- Core Web Vitals (Mobile): LCP ${formatMs(audit.lcpMs)}, CLS ${formatCls(audit.cls)}, FCP ${formatMs(audit.fcpMs)}, INP ${formatMs(audit.inpMs)}, TTFB ${formatMs(audit.ttfbMs)}
${spaNote}
1. MISSING SEO & SOCIAL TAGS:
${tagLines}

2. MISSING KEYWORDS & PLACEMENT GAPS:
${keywordLines}

3. PERFORMANCE OPTIMIZATION OPPORTUNITIES:
${perfLines}

4. AEO / GEO (AI SEARCH ENGINE) SUGGESTIONS:
${aeoLines}
${dupLines ? `\n5. DUPLICATE TITLES & DESCRIPTIONS:\n${dupLines}\n` : ""}

INSTRUCTIONS:
- Update the application's routing, layout, and page head/metadata components to add all missing tags (<title>, meta[description], link[canonical], meta[robots], og:title, og:description, og:image, twitter:card, single <h1>, img alt attributes, and JSON-LD structured data) on every affected route.
- Naturally integrate the missing keywords into each affected page's <title>, meta[description], <h1>, and body copy without keyword stuffing.
- Address the performance opportunities above (code-splitting/lazy loading, next-gen image formats, removing render-blocking assets).
- Keep all existing UI and functionality intact, then verify the build and lint pass.`;

  const seoTagsPrompt = `Fix the missing SEO and social metadata tags on ${audit.url} (${audit.hostname}) across the following pages:
${spaNote}
MISSING TAGS BY PAGE:
${tagLines}

REQUIREMENTS:
- Add unique, descriptive <title> (30–60 chars) and meta[description] (70–160 chars) per route.
- Add <link rel="canonical"> pointing to the canonical URL of each page.
- Add Open Graph tags (og:title, og:description, og:image, og:type, og:url) and Twitter Card tags (twitter:card="summary_large_image", twitter:title, twitter:description, twitter:image).
- Ensure every page has exactly one <h1> heading and all <img> elements have descriptive alt text.
- Add valid Schema.org JSON-LD structured data and a /sitemap.xml + /robots.txt.`;

  const keywordsPrompt = `Optimize keyword placement on ${audit.url} (${audit.hostname}) for the following gaps:

KEYWORD PLACEMENT GAPS:
${keywordLines}

REQUIREMENTS:
- Include the target keyword naturally in the page <title>, meta[description], primary <h1>, and opening body paragraph on each listed route.
- Keep titles under 60 characters and meta descriptions under 160 characters.
- Preserve existing copy tone and avoid keyword stuffing.`;

  const perfPrompt = `Improve Web Performance and Core Web Vitals for ${audit.url} (${audit.hostname}):

CURRENT VITALS (Mobile):
- Mobile Score: ${audit.mobileScore}/100 | Desktop Score: ${audit.desktopScore}/100
- LCP: ${formatMs(audit.lcpMs)} (target <= 2.5s)
- CLS: ${formatCls(audit.cls)} (target <= 0.10)
- FCP: ${formatMs(audit.fcpMs)} (target <= 1.8s)
- INP: ${formatMs(audit.inpMs)} (target <= 200ms)
- TTFB: ${formatMs(audit.ttfbMs)} (target <= 800ms)

TOP OPPORTUNITIES TO FIX:
${perfLines}

REQUIREMENTS:
- Reduce unused JavaScript via route-based code splitting and dynamic imports.
- Serve responsive images in WebP/AVIF with explicit width/height to eliminate CLS.
- Defer non-critical scripts/stylesheets and preload critical fonts/hero assets.`;

  const items: SolutionPromptItem[] = [];
  const hasTagGaps = tagGaps.length > 0 || dupTitles.length > 0 || dupDescs.length > 0;
  const hasKeywordGaps = keywordGaps.length > 0;
  const hasAeoGaps = aeoGaps.length > 0;
  const hasPerfGaps =
    opportunities.length > 0 ||
    audit.mobileScore < 90 ||
    audit.desktopScore < 90;

  const activeCategoryCount =
    Number(hasTagGaps) +
    Number(hasKeywordGaps) +
    Number(hasAeoGaps) +
    Number(hasPerfGaps);

  if (activeCategoryCount > 1) {
    items.push({
      id: "master",
      title: "Complete AI Fix Prompt (All Errors)",
      badge: `${tagGaps.length + keywordGaps.length + opportunities.length} total items`,
      summary:
        "All-in-one prompt covering only the detected issues for this audit.",
      prompt: masterPrompt,
    });
  }

  if (hasTagGaps) {
    items.push({
      id: "seo-tags",
      title: "Fix Missing SEO, Canonical & Open Graph Tags",
      badge: `${tagGaps.length} tag gaps`,
      summary:
        "Resolves missing <title>, meta[description], canonical, robots, og:*, twitter:card, <h1>, and JSON-LD.",
      prompt: seoTagsPrompt,
    });
  }

  if (hasKeywordGaps) {
    items.push({
      id: "keywords",
      title: "Fix Missing Keywords & Heading Placement",
      badge: `${keywordGaps.length} keyword gaps`,
      summary:
        "Targets pages where keywords are missing from body, <title>, meta[description], or <h1>.",
      prompt: keywordsPrompt,
    });
  }

  if (hasAeoGaps) {
    items.push({
      id: "aeo-geo",
      title: "Implement AEO & GEO Recommendations",
      badge: `${aeoGaps.length} AI search gaps`,
      summary:
        "Adds /llms.txt, FAQPage/Entity JSON-LD, AI crawler access, and answer-ready headings.",
      prompt: `Improve Answer Engine Optimization (AEO) and Generative Engine Optimization (GEO) for ${audit.url} (${audit.hostname}) so ChatGPT, Perplexity, Claude, and Google AI Overviews cite your pages:\n\nAEO/GEO GAPS:\n${aeoLines}\n\nREQUIREMENTS:\n- Implement each recommendation above while preserving existing page design and copy.`,
    });
  }

  if (hasPerfGaps) {
    items.push({
      id: "performance",
      title: "Fix Core Web Vitals & Performance Bottlenecks",
      badge: `${opportunities.length} opportunities`,
      summary:
        "Targets LCP, CLS, FCP, INP, TTFB, and top Lighthouse optimization opportunities.",
      prompt: perfPrompt,
    });
  }

  return items;
}

export function SolutionPromptsAccordion({
  audit,
}: SolutionPromptsAccordionProps) {
  const prompts = useMemo(() => buildPrompts(audit), [audit]);
  const [openId, setOpenId] = useState<string | null>(
    prompts[0]?.id ?? null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (prompts.length === 0) {
    return null;
  }

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2000);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              AI Solution Prompts (Copy &amp; Fix)
            </h2>
            <p className="text-xs text-zinc-500">
              Copy a tailored prompt and paste it into your AI coding assistant
              to resolve these audit errors
            </p>
          </div>
        </div>
      </div>

      <div className="ios-card divide-y divide-white/[0.08] overflow-hidden rounded-[22px]">
        {prompts.map((item) => {
          const isOpen = openId === item.id;
          const isCopied = copiedId === item.id;

          return (
            <div key={item.id}>
              <div className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-zinc-900/90 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-100">
                        {item.title}
                      </span>
                      <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">{item.summary}</p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.prompt)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                      isCopied
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-zinc-700 bg-zinc-950 text-zinc-200 hover:border-emerald-500/40 hover:text-emerald-300"
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Prompt</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    aria-label={isOpen ? "Collapse prompt" : "Expand prompt"}
                    className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        isOpen ? "rotate-180 text-zinc-100" : ""
                      }`}
                    />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="border-t border-zinc-800/80 bg-zinc-950/90 p-5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      Prompt Preview
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.prompt)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied to clipboard</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy to clipboard</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-4 font-mono text-xs leading-relaxed text-zinc-200">
                    {item.prompt}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
