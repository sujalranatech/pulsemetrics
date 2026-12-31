import { NextResponse } from "next/server";
import { listMonitors, updateMonitorResult } from "@/lib/db";
import { runFullAudit } from "@/lib/audit-runner";
import { hasAuthorizedApiWrite } from "@/lib/write-access";

export async function POST(request: Request) {
  if (!hasAuthorizedApiWrite(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const monitors = await listMonitors();
  const results: Array<{
    id: string;
    hostname: string;
    mobileScore: number;
    status: "ok" | "alert";
  }> = [];

  for (const monitor of monitors) {
    try {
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
        await fetch(monitor.webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: `PulseMetrics Alert: ${monitor.hostname} mobile score (${record.mobileScore}) is below threshold (${monitor.minScore}).`,
            hostname: monitor.hostname,
            mobileScore: record.mobileScore,
            auditId: record.id,
          }),
          signal: AbortSignal.timeout(5000),
        }).catch(() => {});
      }

      results.push({
        id: monitor.id,
        hostname: monitor.hostname,
        mobileScore: record.mobileScore,
        status,
      });
    } catch {
      // Skip failing monitor in batch
    }
  }

  return NextResponse.json({
    checked: results.length,
    results,
  });
}
