import { extractMetaTags } from "./meta-extractor";
import {
  buildSimulatedStrategyAudit,
  fetchPageSpeedStrategy,
  normalizeAuditUrl,
  PageSpeedQuotaError,
} from "./pagespeed";
import { saveAudit } from "./db";
import type { AuditRecord, MetaTagsResult } from "./types";

function fallbackMetaResult(url: string, reason: string): MetaTagsResult {
  return {
    finalUrl: url,
    statusCode: 0,
    responseTimeMs: 0,
    title: null,
    description: null,
    canonical: null,
    robots: null,
    viewport: null,
    charset: null,
    lang: null,
    favicon: null,
    ogTitle: null,
    ogDescription: null,
    ogImage: null,
    ogType: null,
    ogUrl: null,
    twitterCard: null,
    twitterTitle: null,
    twitterDescription: null,
    twitterImage: null,
    h1Count: 0,
    h1Texts: [],
    imgWithoutAlt: 0,
    imgTotal: 0,
    structuredDataCount: 0,
    seoIssues: [
      {
        severity: "warning",
        label: "HTML meta extraction unavailable",
        detail: reason,
      },
    ],
  };
}

export async function runFullAudit(
  rawUrl: string,
  options: { allowSimulatedFallback?: boolean; keywords?: string[]; visitorScope?: string } = {
    allowSimulatedFallback: true,
  }
): Promise<AuditRecord> {
  const allowSimulatedFallback = options.allowSimulatedFallback ?? true;
  const parsedUrl = normalizeAuditUrl(rawUrl);
  const targetUrl = parsedUrl.toString();

  const [mobileRes, desktopRes, metaRes] = await Promise.allSettled([
    fetchPageSpeedStrategy(targetUrl, "mobile"),
    fetchPageSpeedStrategy(targetUrl, "desktop"),
    extractMetaTags(targetUrl, options.keywords),
  ]);

  if (!allowSimulatedFallback) {
    const failedStrategy = [mobileRes, desktopRes].find((result) => result.status === "rejected");
    if (failedStrategy && failedStrategy.status === "rejected") {
      throw failedStrategy.reason instanceof Error
        ? failedStrategy.reason
        : new Error("Could not retrieve measured PageSpeed results.");
    }
  }

  const meta =
    metaRes.status === "fulfilled"
      ? metaRes.value
      : fallbackMetaResult(
          targetUrl,
          metaRes.reason instanceof Error
            ? metaRes.reason.message
            : "Target server rejected direct HTML fetch."
        );

  let isSimulatedLighthouse = false;

  if (mobileRes.status === "rejected" && desktopRes.status === "rejected") {
    const firstError = mobileRes.reason;
    if (
      allowSimulatedFallback &&
      firstError instanceof PageSpeedQuotaError
    ) {
      isSimulatedLighthouse = true;
    } else if (firstError instanceof PageSpeedQuotaError) {
      throw firstError;
    } else {
      const reason =
        firstError instanceof Error
          ? firstError.message
          : "Failed to reach Google PageSpeed Insights API.";
      throw new Error(reason);
    }
  }

  const mobile =
    mobileRes.status === "fulfilled"
      ? mobileRes.value
      : isSimulatedLighthouse
        ? buildSimulatedStrategyAudit(targetUrl, "mobile", meta.responseTimeMs)
        : {
            ...(desktopRes.status === "fulfilled"
              ? desktopRes.value
              : buildSimulatedStrategyAudit(
                  targetUrl,
                  "mobile",
                  meta.responseTimeMs
                )),
            strategy: "mobile" as const,
          };

  const desktop =
    desktopRes.status === "fulfilled"
      ? desktopRes.value
      : isSimulatedLighthouse
        ? buildSimulatedStrategyAudit(
            targetUrl,
            "desktop",
            meta.responseTimeMs ? meta.responseTimeMs * 0.6 : undefined
          )
        : {
            ...mobile,
            strategy: "desktop" as const,
          };

  const record = await saveAudit({
    url: targetUrl,
    hostname: parsedUrl.hostname,
    mobileScore: mobile.scores.performance,
    desktopScore: desktop.scores.performance,
    seoScore: Math.round((mobile.scores.seo + desktop.scores.seo) / 2),
    accessibilityScore: Math.round(
      (mobile.scores.accessibility + desktop.scores.accessibility) / 2
    ),
    bestPracticesScore: Math.round(
      (mobile.scores.bestPractices + desktop.scores.bestPractices) / 2
    ),
    lcpMs: mobile.vitals.lcpMs,
    cls: mobile.vitals.cls,
    fcpMs: mobile.vitals.fcpMs,
    inpMs: mobile.vitals.inpMs,
    ttfbMs: mobile.vitals.ttfbMs,
    mobile,
    desktop,
    meta,
    isSimulatedLighthouse,
  }, options.visitorScope);

  return record;
}
