"use client";

import { useActionState } from "react";
import { Loader2, RotateCw } from "lucide-react";
import { runAuditAction, type AuditActionState } from "@/app/actions";

interface RerunAuditButtonProps {
  url: string;
  keywords?: string[];
  compact?: boolean;
}

const INITIAL_STATE: AuditActionState = { error: null };

export function RerunAuditButton({
  url,
  keywords,
  compact = false,
}: RerunAuditButtonProps) {
  const [, formAction, isPending] = useActionState(
    runAuditAction,
    INITIAL_STATE
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="url" value={url} />
      <input type="hidden" name="mode" value="standard" />
      {keywords && keywords.length > 0 && (
        <input type="hidden" name="keywords" value={keywords.join(", ")} />
      )}
      <button
        type="submit"
        disabled={isPending}
        title="Re-run audit for this URL"
        className={
          compact
            ? "inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-emerald-500/40 hover:text-emerald-300 disabled:opacity-60"
            : "inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
        }
      >
        {isPending ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Re-running...</span>
          </>
        ) : (
          <>
            <RotateCw className="h-3.5 w-3.5" />
            <span>{compact ? "Re-run" : "Re-run Audit"}</span>
          </>
        )}
      </button>
    </form>
  );
}
