import { Bot, CheckCircle2, Sparkles, AlertTriangle } from "lucide-react";
import type { AeoGeoReport } from "@/lib/types";

interface AeoGeoCardProps {
  report: AeoGeoReport;
}

export function AeoGeoCard({ report }: AeoGeoCardProps) {
  const tone =
    report.score >= 80
      ? "border-[#30d158]/30 bg-[#30d158]/15 text-[#30d158]"
      : report.score >= 50
        ? "border-[#ff9f0a]/30 bg-[#ff9f0a]/15 text-[#ff9f0a]"
        : "border-[#ff453a]/30 bg-[#ff453a]/15 text-[#ff453a]";

  return (
    <section className="ios-card space-y-5 rounded-[24px] p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#bf5af2]/15 text-[#bf5af2]">
            <Bot className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">
              AEO &amp; GEO Readiness (AI Search &amp; Answer Engines)
            </h2>
            <p className="text-xs text-zinc-400">
              Optimizes visibility in ChatGPT, Perplexity, Claude, and Google AI
              Overviews
            </p>
          </div>
        </div>

        <span
          className={`self-start rounded-full border px-3 py-1 font-mono text-xs font-semibold sm:self-center ${tone}`}
        >
          AEO/GEO Score: {report.score}/100
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {report.checks.map((check) => (
          <div
            key={check.id}
            className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-black/45 p-4"
          >
            {check.passed ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#30d158]" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff9f0a]" />
            )}
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-semibold text-white">
                {check.label}
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-400">
                {check.detail}
              </p>
              {!check.passed && check.recommendation && (
                <p className="flex items-start gap-1.5 pt-1 text-[11px] text-[#64d2ff]">
                  <Sparkles className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>{check.recommendation}</span>
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
