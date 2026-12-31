import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { getAuditById } from "@/lib/db";
import { currentAuditScope } from "@/lib/visitor-session";
import { formatCls, formatMs } from "@/lib/metrics";

function scoreColor(score: number): string {
  if (score >= 90) return "#10b981";
  if (score >= 50) return "#f59e0b";
  return "#ef4444";
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  const audit = id ? await getAuditById(id, await currentAuditScope()) : null;
  if (id && !audit) return new Response("Not found", { status: 404, headers: { "Cache-Control": "private, no-store" } });

  const hostname =
    audit?.hostname ?? searchParams.get("host") ?? "pulsemetrics.dev";
  const targetUrl =
    audit?.url ?? "Web Performance, Core Web Vitals & SEO Audit Report";
  const mobileScore = audit?.mobileScore ?? 96;
  const desktopScore = audit?.desktopScore ?? 99;
  const seoScore = audit?.seoScore ?? 100;
  const lcp = audit ? formatMs(audit.lcpMs) : "1.42s";
  const cls = audit ? formatCls(audit.cls) : "0.012";
  const ttfb = audit ? formatMs(audit.ttfbMs) : "180ms";

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#09090b",
          color: "#f4f4f5",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "48px",
                height: "48px",
                borderRadius: "13px",
                background: "linear-gradient(135deg, #0A84FF 0%, #30D158 100%)",
              }}
            >
              <svg width="30" height="30" viewBox="0 0 40 40" fill="none">
                <path
                  d="M8.5 21.5H13.2L16.4 13.5L20.5 27L24.2 17.5L26.8 21.5H31.5"
                  stroke="white"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div style={{ display: "flex", fontSize: "28px", fontWeight: 700 }}>
              <span>Pulse</span>
              <span style={{ color: "#64d2ff" }}>Metrics</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "8px 16px",
              borderRadius: "999px",
              backgroundColor: "#18181b",
              border: "1px solid #27272a",
              fontSize: "16px",
              color: "#a1a1aa",
            }}
          >
            Lighthouse &amp; SEO Audit
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "52px",
              fontWeight: 800,
              letterSpacing: "-0.02em",
              color: "#ffffff",
            }}
          >
            {hostname}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "22px",
              color: "#a1a1aa",
            }}
          >
            {targetUrl.length > 76 ? `${targetUrl.slice(0, 73)}...` : targetUrl}
          </div>
        </div>

        <div style={{ display: "flex", gap: "20px" }}>
          {[
            { label: "Mobile Perf", value: mobileScore },
            { label: "Desktop Perf", value: desktopScore },
            { label: "SEO Score", value: seoScore },
          ].map((card) => (
            <div
              key={card.label}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: "24px 28px",
                borderRadius: "20px",
                backgroundColor: "#18181b",
                border: "1px solid #27272a",
                gap: "8px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: "18px",
                  color: "#a1a1aa",
                }}
              >
                {card.label}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "54px",
                  fontWeight: 800,
                  color: scoreColor(card.value),
                }}
              >
                {card.value}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #27272a",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#d4d4d8",
          }}
        >
          <div style={{ display: "flex", gap: "36px" }}>
            <span>LCP: {lcp}</span>
            <span>CLS: {cls}</span>
            <span>TTFB: {ttfb}</span>
          </div>
          <div style={{ display: "flex", color: "#10b981", fontSize: "18px" }}>
            pulsemetrics.dev
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" },
    }
  );
}
