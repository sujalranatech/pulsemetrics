import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function ReadOnlyNotice({ historyLink = false }: { historyLink?: boolean }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-4 text-sm text-zinc-200 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
        <div>
          <p className="font-semibold text-emerald-300">Your private browser session</p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">Search and compare websites. Only this browser can see its own audit history. Owner monitors and deletion are disabled for public visitors.</p>
        </div>
      </div>
      {historyLink && (
        <Link href="/#history" className="shrink-0 rounded-xl border border-emerald-500/30 px-3 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/10">
          Browse your audits
        </Link>
      )}
    </div>
  );
}
