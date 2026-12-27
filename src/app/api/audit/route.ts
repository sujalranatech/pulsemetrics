import { NextResponse, type NextRequest } from "next/server";
import { runFullAudit } from "@/lib/audit-runner";

export async function POST(request: NextRequest) {
  const configuredToken = process.env.PULSEMETRICS_API_TOKEN?.trim();
  if (configuredToken) {
    const authHeader = request.headers.get("authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (token !== configuredToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let body: {
    url?: string;
    minMobileScore?: number;
    minSeoScore?: number;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.url) {
    return NextResponse.json(
      { error: "Missing required field: url" },
      { status: 400 }
    );
  }

  try {
    const record = await runFullAudit(body.url, {
      allowSimulatedFallback: true,
    });

    const minMobile = body.minMobileScore ?? 0;
    const minSeo = body.minSeoScore ?? 0;
    const passed =
      record.mobileScore >= minMobile && record.seoScore >= minSeo;

    return NextResponse.json(
      {
        ok: true,
        passed,
        auditId: record.id,
        reportUrl: `/audits/${record.id}`,
        ogImageUrl: `/api/og?id=${record.id}`,
        hostname: record.hostname,
        isSimulatedLighthouse: Boolean(record.isSimulatedLighthouse),
        scores: {
          mobile: record.mobileScore,
          desktop: record.desktopScore,
          seo: record.seoScore,
          accessibility: record.accessibilityScore,
          bestPractices: record.bestPracticesScore,
          aeoGeo: record.meta.seoReport?.aeoGeo?.score ?? null,
        },
        vitals: {
          lcpMs: record.lcpMs,
          cls: record.cls,
          fcpMs: record.fcpMs,
          inpMs: record.inpMs,
          ttfbMs: record.ttfbMs,
        },
      },
      { status: passed ? 200 : 422 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Audit failed",
      },
      { status: 400 }
    );
  }
}
