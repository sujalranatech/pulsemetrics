"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createMonitor,
  deleteAuditById,
  deleteMonitorById,
  listMonitors,
  updateMonitorResult,
} from "@/lib/db";
import { runFullAudit } from "@/lib/audit-runner";
import { normalizeAuditUrl, PageSpeedQuotaError } from "@/lib/pagespeed";
import { assertInteractiveWrites, canUseInteractiveWrites, READ_ONLY_MESSAGE } from "@/lib/write-access";
import { createAuditScope } from "@/lib/visitor-session";

export interface AuditActionState {
  error: string | null;
  quotaExceeded?: boolean;
  lastUrl?: string;
}

export async function runAuditAction(
  _prevState: AuditActionState,
  formData: FormData
): Promise<AuditActionState> {

  const rawUrl = String(formData.get("url") ?? "");
  const mode = String(formData.get("mode") ?? "standard");
  const rawKeywords = String(formData.get("keywords") ?? "");
  const keywords = rawKeywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  let normalizedUrl: string;
  try {
    normalizedUrl = normalizeAuditUrl(rawUrl).toString();
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Invalid URL.",
    };
  }

  // Optional streaming SSR mode: redirects immediately to /audits/live?url=...
  // where React Suspense streams the PageSpeed & Meta extraction results.
  if (mode === "stream" && canUseInteractiveWrites()) {
    const kwParam =
      keywords.length > 0
        ? `&keywords=${encodeURIComponent(keywords.join(","))}`
        : "";
    redirect(`/audits/live?url=${encodeURIComponent(normalizedUrl)}${kwParam}`);
  }

  let recordId: string;
  try {
    const visitorScope = await createAuditScope();
    const record = await runFullAudit(normalizedUrl, {
      visitorScope,
      allowSimulatedFallback: true,
      keywords,
    });
    recordId = record.id;
  } catch (err) {
    if (err instanceof PageSpeedQuotaError) {
      return {
        error: err.message,
        quotaExceeded: true,
        lastUrl: normalizedUrl,
      };
    }
    return {
      error:
        err instanceof Error
          ? err.message
          : "Audit failed. Please check the URL and try again.",
    };
  }

  revalidatePath("/");
  redirect(`/audits/${recordId}`);
}

export async function deleteAuditAction(formData: FormData): Promise<void> {
  assertInteractiveWrites();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;

  await deleteAuditById(id);
  revalidatePath("/");
}

export async function compareUrlsAction(
  _prevState: AuditActionState,
  formData: FormData
): Promise<AuditActionState> {

  const rawA = String(formData.get("urlA") ?? "");
  const rawB = String(formData.get("urlB") ?? "");

  let urlA: string;
  let urlB: string;
  try {
    urlA = normalizeAuditUrl(rawA).toString();
    urlB = normalizeAuditUrl(rawB).toString();
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Invalid URL.",
    };
  }

  let comparisonUrl: string;
  try {
    const visitorScope = await createAuditScope();
    const [recA, recB] = await Promise.all([
      runFullAudit(urlA, { allowSimulatedFallback: true, visitorScope }),
      runFullAudit(urlB, { allowSimulatedFallback: true, visitorScope }),
    ]);
    comparisonUrl = "/compare?a=" + recA.id + "&b=" + recB.id;
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "Comparison failed. Please check both URLs.",
    };
  }
  revalidatePath("/");
  redirect(comparisonUrl);
}

export async function createMonitorAction(
  _prevState: AuditActionState,
  formData: FormData
): Promise<AuditActionState> {
  if (!canUseInteractiveWrites()) return { error: READ_ONLY_MESSAGE };

  const rawUrl = String(formData.get("url") ?? "");
  const interval =
    String(formData.get("interval") ?? "daily") === "weekly"
      ? "weekly"
      : "daily";
  const minScore = Math.max(
    1,
    Math.min(100, Number(formData.get("minScore") ?? 80) || 80)
  );
  const webhookRaw = String(formData.get("webhookUrl") ?? "").trim();

  let parsed: URL;
  try {
    parsed = normalizeAuditUrl(rawUrl);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Invalid URL.",
    };
  }

  await createMonitor({
    url: parsed.toString(),
    hostname: parsed.hostname,
    interval,
    minScore,
    webhookUrl: webhookRaw || null,
  });

  revalidatePath("/monitors");
  return { error: null };
}

export async function runMonitorNowAction(formData: FormData): Promise<void> {
  assertInteractiveWrites();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;

  const monitors = await listMonitors();
  const monitor = monitors.find((m) => m.id === id);
  if (!monitor) return;

  const record = await runFullAudit(monitor.url, {
    allowSimulatedFallback: false,
  });
  const status = record.mobileScore < monitor.minScore ? "alert" : "ok";

  await updateMonitorResult(monitor.id, {
    lastCheckedAt: new Date().toISOString(),
    lastMobileScore: record.mobileScore,
    lastAuditId: record.id,
    status,
  });

  if (status === "alert" && monitor.webhookUrl) {
    try {
      await fetch(monitor.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `PulseMetrics Alert: ${monitor.hostname} mobile score (${record.mobileScore}) dropped below threshold (${monitor.minScore}).`,
          hostname: monitor.hostname,
          mobileScore: record.mobileScore,
          desktopScore: record.desktopScore,
          seoScore: record.seoScore,
          auditId: record.id,
        }),
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      // Ignore webhook delivery failures in UI action
    }
  }

  revalidatePath("/monitors");
  revalidatePath("/");
}

export async function deleteMonitorAction(formData: FormData): Promise<void> {
  assertInteractiveWrites();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;
  await deleteMonitorById(id);
  revalidatePath("/monitors");
}
