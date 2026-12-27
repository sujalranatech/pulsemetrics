"use client";

import { useActionState, useState } from "react";
import { AlertCircle, GitCompare, Globe, Loader2 } from "lucide-react";
import { compareUrlsAction, type AuditActionState } from "@/app/actions";

const INITIAL_STATE: AuditActionState = { error: null };

export function CompareForm({
  initialA = "",
  initialB = "",
}: {
  initialA?: string;
  initialB?: string;
}) {
  const [urlA, setUrlA] = useState(initialA);
  const [urlB, setUrlB] = useState(initialB);
  const [state, formAction, isPending] = useActionState(
    compareUrlsAction,
    INITIAL_STATE
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="relative flex items-center rounded-xl border border-zinc-800 bg-zinc-950/80 px-3">
          <Globe className="pointer-events-none h-4 w-4 shrink-0 text-emerald-400" />
          <input
            type="text"
            name="urlA"
            value={urlA}
            onChange={(e) => setUrlA(e.target.value)}
            placeholder="https://your-site.com (Site A)"
            required
            disabled={isPending}
            className="w-full bg-transparent py-3 pl-2.5 pr-2 font-mono text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
        </div>

        <div className="relative flex items-center rounded-xl border border-zinc-800 bg-zinc-950/80 px-3">
          <Globe className="pointer-events-none h-4 w-4 shrink-0 text-cyan-400" />
          <input
            type="text"
            name="urlB"
            value={urlB}
            onChange={(e) => setUrlB(e.target.value)}
            placeholder="https://competitor.com (Site B)"
            required
            disabled={isPending}
            className="w-full bg-transparent py-3 pl-2.5 pr-2 font-mono text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:opacity-60"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Comparing both sites...</span>
            </>
          ) : (
            <>
              <GitCompare className="h-4 w-4" />
              <span>Run Side-by-Side Comparison</span>
            </>
          )}
        </button>
      </div>

      {state.error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{state.error}</span>
        </div>
      )}
    </form>
  );
}
