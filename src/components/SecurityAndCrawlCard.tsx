import {
  AlertTriangle,
  CheckCircle2,
  Link2Off,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { CrawlHealthSummary } from "@/lib/types";

interface SecurityAndCrawlCardProps {
  health: CrawlHealthSummary;
}

export function SecurityAndCrawlCard({ health }: SecurityAndCrawlCardProps) {
  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-zinc-100">
              HTTP Security Headers
            </h3>
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${
              health.securityScore >= 80
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : health.securityScore >= 50
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-300"
            }`}
          >
            {health.securityScore}/100
          </span>
        </div>

        <div className="divide-y divide-zinc-800/70">
          {health.securityHeaders.map((item) => (
            <div key={item.header} className="flex items-start gap-2.5 py-2.5">
              {item.present ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
              )}
              <div className="min-w-0 flex-1">
                <div className="font-mono text-xs font-medium text-zinc-200">
                  {item.header}
                </div>
                <div className="truncate text-[11px] text-zinc-500">
                  {item.present ? item.value : item.recommendation}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link2Off className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-zinc-100">
              Robots, Sitemap &amp; Link Health
            </h3>
          </div>
          <span className="font-mono text-xs text-zinc-500">
            {health.checkedLinksCount} links checked
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3.5">
            <div className="text-[11px] text-zinc-500">robots.txt</div>
            <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold">
              {health.robotsTxtPresent ? (
                health.robotsAllowsRoot ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-400">
                      Present &amp; Crawlable
                    </span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                    <span className="text-rose-400">Blocks Root (/)</span>
                  </>
                )
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                  <span className="text-amber-300">Not Found</span>
                </>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3.5">
            <div className="text-[11px] text-zinc-500">sitemap.xml</div>
            <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold">
              {health.sitemapPresent ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="truncate text-emerald-400">Detected</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                  <span className="text-amber-300">Not Found</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-zinc-300">
            Broken Links ({health.brokenLinks.length})
          </div>
          {health.brokenLinks.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              No broken links (4xx/5xx) detected across sampled URLs.
            </div>
          ) : (
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {health.brokenLinks.map((bl) => (
                <div
                  key={bl.url}
                  className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs"
                >
                  <span className="truncate font-mono text-rose-200">
                    {bl.url}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-rose-300">
                    {bl.statusText}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
