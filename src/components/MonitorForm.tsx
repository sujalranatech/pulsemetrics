"use client";

import { useActionState, useState } from "react";
import { AlertCircle, BellPlus, Globe, Loader2 } from "lucide-react";
import { createMonitorAction, type AuditActionState } from "@/app/actions";

const INITIAL_STATE: AuditActionState = { error: null };

export function MonitorForm() {
  const [url, setUrl] = useState("");
  const [state, formAction, isPending] = useActionState(
    createMonitorAction,
    INITIAL_STATE
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 md:grid-cols-12">
        <div className="relative flex items-center rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 md:col-span-5">
          <Globe className="pointer-events-none h-4 w-4 shrink-0 text-zinc-500" />
          <input
            type="text"
            name="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-site.com"
            required
            disabled={isPending}
            className="w-full bg-transparent py-2.5 pl-2.5 pr-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
        </div>

        <select
          name="interval"
          defaultValue="daily"
          disabled={isPending}
          className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2.5 text-xs text-zinc-200 focus:outline-none md:col-span-2"
        >
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
        </select>

        <input
          type="number"
          name="minScore"
          defaultValue={80}
          min={1}
          max={100}
          title="Alert if Mobile Performance drops below this score"
          disabled={isPending}
          className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2.5 font-mono text-xs text-zinc-200 focus:outline-none md:col-span-2"
        />

        <input
          type="url"
          name="webhookUrl"
          placeholder="Optional Slack/Discord webhook URL"
          disabled={isPending}
          className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2.5 font-mono text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none md:col-span-3"
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-zinc-500">
          Trigger all monitors via{" "}
          <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-zinc-300">
            POST /api/monitors/run
          </code>{" "}
          or click &ldquo;Check Now&rdquo; below.
        </p>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:opacity-60"
        >
          {isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Adding...</span>
            </>
          ) : (
            <>
              <BellPlus className="h-3.5 w-3.5" />
              <span>Add Monitor</span>
            </>
          )}
        </button>
      </div>

      {state.error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{state.error}</span>
        </div>
      )}
    </form>
  );
}
