"use client";

import { useActionState, useState } from "react";
import {
  Globe,
  Loader2,
  Radio,
  Sparkles,
  AlertCircle,
  Play,
} from "lucide-react";
import { runAuditAction, type AuditActionState } from "@/app/actions";

const PRESET_URLS = [
  "https://vercel.com",
  "https://nextjs.org",
  "https://stripe.com",
  "https://linear.app",
];

const INITIAL_STATE: AuditActionState = { error: null };

export function AuditForm({ allowStream = false }: { allowStream?: boolean }) {
  const [url, setUrl] = useState("");
  const [state, formAction, isPending] = useActionState(
    runAuditAction,
    INITIAL_STATE
  );

  return (
    <div className="w-full">
      <form action={formAction} className="space-y-3">
        <div className="flex flex-col gap-2 rounded-[22px] border border-white/[0.1] bg-[#1c1c1e]/95 p-2 shadow-2xl shadow-black/60 backdrop-blur-xl sm:flex-row sm:items-center">
          <div className="relative flex flex-1 items-center">
            <Globe className="pointer-events-none absolute left-3.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              name="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://your-domain.com"
              aria-label="Website URL to audit"
              required
              disabled={isPending}
              className="w-full rounded-2xl bg-transparent py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              name="mode"
              value="standard"
              disabled={isPending}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#0a84ff] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#3399ff] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#0a84ff]/50 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-initial"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Auditing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Run Audit</span>
                </>
              )}
            </button>

            {allowStream && (
            <button
              type="submit"
              name="mode"
              value="stream"
              disabled={isPending}
              title="Stream results progressively via SSR + React Suspense"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/[0.1] bg-[#2c2c2e] px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition-all hover:bg-[#3a3a3c] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Radio className="h-3.5 w-3.5 text-[#64d2ff]" />
              <span className="hidden md:inline">Stream</span>
            </button>
            )}
          </div>
        </div>

        {state.error && (
          <div
            role="alert"
            className="space-y-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div className="space-y-1">
                <p>{state.error}</p>
                {state.quotaExceeded && (
                  <p className="text-xs text-rose-200/80">
                    Google&apos;s shared unauthenticated PageSpeed quota is
                    exhausted. Add a free{" "}
                    <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-amber-300">
                      PAGESPEED_API_KEY
                    </code>{" "}
                    in{" "}
                    <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-amber-300">
                      .env.local
                    </code>{" "}
                    (25,000 queries/day) and restart the dev server, or preview
                    using live HTML Meta extraction + demo Lighthouse metrics:
                  </p>
                )}
              </div>
            </div>

            {state.quotaExceeded && state.lastUrl && (
              <div>
                <button
                  type="submit"
                  name="fallback"
                  value="demo"
                  disabled={isPending}
                  onClick={() => setUrl(state.lastUrl ?? url)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/25 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  Run with Live Meta + Demo Lighthouse
                </button>
              </div>
            )}
          </div>
        )}
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-500">
        <span>Suggestions:</span>
        {PRESET_URLS.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={isPending}
            onClick={() => setUrl(preset)}
            className="rounded-full border border-white/[0.08] bg-[#1c1c1e] px-3 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-[#2c2c2e] hover:text-white disabled:opacity-50"
          >
            {preset.replace("https://", "")}
          </button>
        ))}
      </div>
    </div>
  );
}
