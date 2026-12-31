import { Suspense } from "react";
import { Gauge, Layers, SearchCheck, Zap } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { AuditForm } from "@/components/AuditForm";
import { AuditHistoryList } from "@/components/AuditHistoryList";
import { isDatabaseConfigured } from "@/lib/db";
import { canUseInteractiveWrites } from "@/lib/write-access";
import { ReadOnlyNotice } from "@/components/ReadOnlyNotice";

const CAPABILITIES = [
  {
    icon: Gauge,
    title: "Mobile & Desktop PSI",
    desc: "Parallel Lighthouse audits for Performance, SEO, Accessibility, and Best Practices.",
    accent: "text-[#0a84ff] bg-[#0a84ff]/15",
  },
  {
    icon: Zap,
    title: "Core Web Vitals",
    desc: "LCP, CLS, FCP, INP, and TTFB rated against Google production thresholds.",
    accent: "text-[#30d158] bg-[#30d158]/15",
  },
  {
    icon: SearchCheck,
    title: "Site-Wide SEO & Keywords",
    desc: "Multi-page crawl across HTML, sitemaps & SPAs for missing keywords and tags.",
    accent: "text-[#64d2ff] bg-[#64d2ff]/15",
  },
  {
    icon: Layers,
    title: "Dynamic OG Cards",
    desc: "Shareable 1200×630 PNG report cards generated on demand via next/og.",
    accent: "text-[#bf5af2] bg-[#bf5af2]/15",
  },
];

function HistoryFallback() {
  return (
    <div className="space-y-3">
      <div className="h-5 w-36 animate-pulse rounded-full bg-[#1c1c1e]" />
      <div className="space-y-2 rounded-[22px] border border-white/[0.08] bg-[#1c1c1e] p-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-14 animate-pulse rounded-xl bg-[#2c2c2e]/70"
          />
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  const backend = isDatabaseConfigured() ? "prisma" : "local";

  return (
    <div className="relative flex min-h-screen flex-col bg-black">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(10,132,255,0.16),rgba(94,92,230,0.06)_45%,transparent_75%)]" />

      <Navbar storageBackend={backend} />

      <main className="relative mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <section className="ios-glass relative overflow-hidden rounded-[28px] p-6 sm:p-10 lg:p-12">
          <div className="mx-auto max-w-3xl space-y-5 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.06] px-3.5 py-1 text-xs font-medium text-zinc-200">
              <span className="h-2 w-2 rounded-full bg-[#30d158]" />
              Web Performance &amp; SEO Intelligence
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Web Vitals &amp; SEO,{" "}
              <span className="bg-gradient-to-r from-[#0a84ff] via-[#64d2ff] to-[#30d158] bg-clip-text text-transparent">
                crystal clear.
              </span>
            </h1>

            <p className="mx-auto max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
              Audit mobile and desktop speed, inspect Core Web Vitals, check
              every page for missing keywords and tags, and copy AI-ready fixes.
            </p>

            <div className="mx-auto max-w-2xl pt-2 text-left">
              <AuditForm allowStream={canUseInteractiveWrites()} />
              {!canUseInteractiveWrites() && <ReadOnlyNotice historyLink />}
            </div>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-[20px] border border-white/[0.08] bg-black/45 p-4 transition-colors hover:bg-black/65"
                >
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${item.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="mt-3 text-[13px] font-semibold text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <Suspense fallback={<HistoryFallback />}>
          <AuditHistoryList />
        </Suspense>
      </main>

      <footer className="relative border-t border-white/[0.08] bg-black py-6 text-xs text-zinc-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
          <span>
            <strong className="font-semibold text-zinc-300">PulseMetrics</strong>{" "}
            — Performance, Web Vitals &amp; SEO
          </span>
          <span className="text-[11px] text-zinc-600">
            Designed with iOS Dark Vibrancy
          </span>
        </div>
      </footer>
    </div>
  );
}
