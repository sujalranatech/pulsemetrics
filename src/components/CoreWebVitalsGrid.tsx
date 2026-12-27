import {
  formatCls,
  formatMs,
  getRatingTone,
  rateCls,
  rateFcp,
  rateInp,
  rateLcp,
  rateTtfb,
} from "@/lib/metrics";
import type { StrategyAudit, VitalRating } from "@/lib/types";

interface CoreWebVitalsGridProps {
  mobile: StrategyAudit;
  desktop: StrategyAudit;
}

interface VitalCardSpec {
  key: string;
  acronym: string;
  name: string;
  target: string;
  mobileValue: string;
  desktopValue: string;
  rating: VitalRating | null;
}

export function CoreWebVitalsGrid({
  mobile,
  desktop,
}: CoreWebVitalsGridProps) {
  const specs: VitalCardSpec[] = [
    {
      key: "lcp",
      acronym: "LCP",
      name: "Largest Contentful Paint",
      target: "≤ 2.5s",
      mobileValue: formatMs(mobile.vitals.lcpMs),
      desktopValue: formatMs(desktop.vitals.lcpMs),
      rating: rateLcp(mobile.vitals.lcpMs),
    },
    {
      key: "cls",
      acronym: "CLS",
      name: "Cumulative Layout Shift",
      target: "≤ 0.10",
      mobileValue: formatCls(mobile.vitals.cls),
      desktopValue: formatCls(desktop.vitals.cls),
      rating: rateCls(mobile.vitals.cls),
    },
    {
      key: "fcp",
      acronym: "FCP",
      name: "First Contentful Paint",
      target: "≤ 1.8s",
      mobileValue: formatMs(mobile.vitals.fcpMs),
      desktopValue: formatMs(desktop.vitals.fcpMs),
      rating: rateFcp(mobile.vitals.fcpMs),
    },
    {
      key: "inp",
      acronym: "INP",
      name: "Interaction to Next Paint",
      target: "≤ 200ms",
      mobileValue: formatMs(mobile.vitals.inpMs),
      desktopValue: formatMs(desktop.vitals.inpMs),
      rating: rateInp(mobile.vitals.inpMs),
    },
    {
      key: "ttfb",
      acronym: "TTFB",
      name: "Time to First Byte",
      target: "≤ 800ms",
      mobileValue: formatMs(mobile.vitals.ttfbMs),
      desktopValue: formatMs(desktop.vitals.ttfbMs),
      rating: rateTtfb(mobile.vitals.ttfbMs),
    },
  ];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-zinc-100">
          Core Web Vitals
        </h2>
        <span className="text-xs text-zinc-500">
          Rated against Google mobile thresholds
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {specs.map((spec) => {
          const tone = getRatingTone(spec.rating);
          return (
            <div
              key={spec.key}
              className="flex flex-col justify-between rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold tracking-wider text-zinc-400">
                    {spec.acronym}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${tone.bg} ${tone.border} ${tone.text}`}
                  >
                    {tone.label}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">{spec.name}</p>
              </div>

              <div className="mt-4 space-y-1.5 border-t border-zinc-800/80 pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] text-zinc-500">Mobile</span>
                  <span className={`font-mono text-lg font-bold ${tone.text}`}>
                    {spec.mobileValue}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] text-zinc-500">Desktop</span>
                  <span className="font-mono text-sm font-medium text-zinc-200">
                    {spec.desktopValue}
                  </span>
                </div>
                <div className="flex items-baseline justify-between pt-1 text-[10px] text-zinc-500">
                  <span>Target</span>
                  <span className="font-mono">{spec.target}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
