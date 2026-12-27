import type {
  AuditDiagnostic,
  AuditOpportunity,
  CoreWebVitals,
  Strategy,
  StrategyAudit,
} from "./types";

const PSI_ENDPOINT =
  "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

const PLACEHOLDER_KEYS = new Set([
  "your_google_pagespeed_api_key",
  "YOUR_API_KEY",
  "",
]);

export function normalizeAuditUrl(rawInput: string): URL {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error("Please enter a URL to audit.");
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error("Invalid URL format. Example: https://vercel.com");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    !host.includes(".")
  ) {
    throw new Error(
      "Please enter a publicly reachable domain (e.g., https://example.com)."
    );
  }

  return parsed;
}

interface PsiAuditEntry {
  id?: string;
  title?: string;
  description?: string;
  score?: number | null;
  numericValue?: number;
  displayValue?: string;
  details?: {
    type?: string;
    overallSavingsMs?: number;
    overallSavingsBytes?: number;
  };
}

interface PsiCategoryEntry {
  score?: number | null;
}

interface PsiResponse {
  loadingExperience?: {
    metrics?: Record<string, { percentile?: number }>;
  };
  lighthouseResult?: {
    fetchTime?: string;
    categories?: {
      performance?: PsiCategoryEntry;
      seo?: PsiCategoryEntry;
      accessibility?: PsiCategoryEntry;
      "best-practices"?: PsiCategoryEntry;
    };
    audits?: Record<string, PsiAuditEntry>;
  };
  error?: {
    message?: string;
    code?: number;
  };
}

function stripMarkdownLinks(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

function toScore(val: number | null | undefined): number {
  if (typeof val !== "number" || Number.isNaN(val)) return 0;
  return Math.round(val * 100);
}

const DIAGNOSTIC_IDS = [
  "dom-size",
  "total-byte-weight",
  "mainthread-work-breakdown",
  "bootup-time",
  "uses-long-cache-ttl",
  "third-party-summary",
];

export class PageSpeedQuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PageSpeedQuotaError";
  }
}

export async function fetchPageSpeedStrategy(
  url: string,
  strategy: Strategy
): Promise<StrategyAudit> {
  const params = new URLSearchParams({
    url,
    strategy,
  });
  params.append("category", "PERFORMANCE");
  params.append("category", "SEO");
  params.append("category", "ACCESSIBILITY");
  params.append("category", "BEST_PRACTICES");

  const apiKey = process.env.PAGESPEED_API_KEY?.trim();
  if (apiKey && !PLACEHOLDER_KEYS.has(apiKey)) {
    params.set("key", apiKey);
  }

  const response = await fetch(`${PSI_ENDPOINT}?${params.toString()}`, {
    method: "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(45000),
  });

  const data = (await response.json()) as PsiResponse;

  if (!response.ok || data.error) {
    const msg =
      data.error?.message ??
      `PageSpeed Insights API returned HTTP ${response.status}`;
    if (response.status === 429 || /quota exceeded/i.test(msg)) {
      throw new PageSpeedQuotaError(msg);
    }
    throw new Error(msg);
  }

  const lh = data.lighthouseResult;
  const audits = lh?.audits ?? {};
  const fieldMetrics = data.loadingExperience?.metrics ?? {};

  const scores = {
    performance: toScore(lh?.categories?.performance?.score),
    seo: toScore(lh?.categories?.seo?.score),
    accessibility: toScore(lh?.categories?.accessibility?.score),
    bestPractices: toScore(lh?.categories?.["best-practices"]?.score),
  };

  const vitals: CoreWebVitals = {
    lcpMs:
      audits["largest-contentful-paint"]?.numericValue ??
      fieldMetrics.LARGEST_CONTENTFUL_PAINT_MS?.percentile ??
      null,
    cls:
      audits["cumulative-layout-shift"]?.numericValue ??
      (typeof fieldMetrics.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile === "number"
        ? fieldMetrics.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100
        : null),
    fcpMs:
      audits["first-contentful-paint"]?.numericValue ??
      fieldMetrics.FIRST_CONTENTFUL_PAINT_MS?.percentile ??
      null,
    inpMs:
      fieldMetrics.INTERACTION_TO_NEXT_PAINT?.percentile ??
      audits["interaction-to-next-paint"]?.numericValue ??
      audits["max-potential-fid"]?.numericValue ??
      null,
    ttfbMs:
      audits["server-response-time"]?.numericValue ??
      fieldMetrics.EXPERIMENTAL_TIME_TO_FIRST_BYTE?.percentile ??
      null,
  };

  const opportunities: AuditOpportunity[] = [];
  for (const [id, entry] of Object.entries(audits)) {
    if (!entry.title) continue;
    const isOpportunity = entry.details?.type === "opportunity";
    const savingsMs = entry.details?.overallSavingsMs ?? 0;
    const savingsBytes = entry.details?.overallSavingsBytes ?? 0;
    const score = typeof entry.score === "number" ? entry.score : null;

    if (
      (isOpportunity && (score === null || score < 0.9)) ||
      (score !== null && score < 0.75 && (savingsMs > 50 || savingsBytes > 10240))
    ) {
      const impact: AuditOpportunity["impact"] =
        savingsMs >= 500 || (score !== null && score < 0.4)
          ? "high"
          : savingsMs >= 150 || (score !== null && score < 0.7)
            ? "medium"
            : "low";

      opportunities.push({
        id,
        title: entry.title,
        description: stripMarkdownLinks(entry.description ?? ""),
        displayValue: entry.displayValue,
        savingsMs: savingsMs > 0 ? Math.round(savingsMs) : undefined,
        savingsBytes: savingsBytes > 0 ? Math.round(savingsBytes) : undefined,
        score,
        impact,
      });
    }
  }

  opportunities.sort((a, b) => {
    const msDiff = (b.savingsMs ?? 0) - (a.savingsMs ?? 0);
    if (msDiff !== 0) return msDiff;
    return (a.score ?? 1) - (b.score ?? 1);
  });

  const diagnostics: AuditDiagnostic[] = DIAGNOSTIC_IDS.flatMap((id) => {
    const entry = audits[id];
    if (!entry?.title) return [];
    return [
      {
        id,
        title: entry.title,
        displayValue: entry.displayValue,
        score: typeof entry.score === "number" ? entry.score : null,
      },
    ];
  });

  return {
    strategy,
    scores,
    vitals,
    opportunities: opportunities.slice(0, 8),
    diagnostics,
    fetchTime: lh?.fetchTime,
  };
}

export function buildSimulatedStrategyAudit(
  url: string,
  strategy: Strategy,
  realTtfbMs?: number
): StrategyAudit {
  let seed = 0;
  for (let i = 0; i < url.length; i++) {
    seed = (seed * 31 + url.charCodeAt(i)) % 10000;
  }
  const offset = strategy === "desktop" ? 11 : 0;
  const perf = Math.min(99, 76 + ((seed + offset) % 21));
  const seo = Math.min(100, 88 + (seed % 12));
  const a11y = Math.min(100, 85 + ((seed + 3) % 14));
  const bp = Math.min(100, 89 + ((seed + 7) % 11));

  const ttfbMs =
    realTtfbMs && realTtfbMs > 0
      ? Math.round(realTtfbMs)
      : strategy === "mobile"
        ? 420
        : 210;

  return {
    strategy,
    scores: {
      performance: perf,
      seo,
      accessibility: a11y,
      bestPractices: bp,
    },
    vitals: {
      lcpMs: strategy === "mobile" ? 2150 + (seed % 950) : 1180 + (seed % 420),
      cls: Number((0.015 + ((seed % 60) / 1000)).toFixed(3)),
      fcpMs: strategy === "mobile" ? 1280 + (seed % 480) : 680 + (seed % 260),
      inpMs: strategy === "mobile" ? 145 + (seed % 95) : 75 + (seed % 45),
      ttfbMs,
    },
    opportunities: [
      {
        id: "unused-javascript",
        title: "Reduce unused JavaScript",
        description:
          "Reduce unused JavaScript and defer loading scripts until they are required to decrease bytes consumed by network activity.",
        savingsMs: strategy === "mobile" ? 340 : 120,
        savingsBytes: 94200,
        score: 0.62,
        impact: strategy === "mobile" ? "medium" : "low",
      },
      {
        id: "uses-optimized-images",
        title: "Serve images in next-gen formats",
        description:
          "Image formats like WebP and AVIF often provide better compression than PNG or JPEG, which means faster downloads and less data consumption.",
        savingsMs: strategy === "mobile" ? 210 : 80,
        savingsBytes: 68400,
        score: 0.74,
        impact: "medium",
      },
      {
        id: "render-blocking-resources",
        title: "Eliminate render-blocking resources",
        description:
          "Resources are blocking the first paint of your page. Consider delivering critical JS/CSS inline and deferring all non-critical JS/styles.",
        savingsMs: strategy === "mobile" ? 180 : 65,
        score: 0.78,
        impact: "low",
      },
    ],
    diagnostics: [
      {
        id: "total-byte-weight",
        title: "Avoids enormous network payloads",
        displayValue: "Total size was 842 KiB",
        score: 0.92,
      },
      {
        id: "dom-size",
        title: "Avoids an excessive DOM size",
        displayValue: "612 elements",
        score: 0.95,
      },
      {
        id: "uses-long-cache-ttl",
        title: "Serve static assets with an efficient cache policy",
        displayValue: "4 resources found",
        score: 0.75,
      },
    ],
    fetchTime: new Date().toISOString(),
  };
}
