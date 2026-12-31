import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, GitCompare, Trophy } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { CompareForm } from "@/components/CompareForm";
import { CompareCharts } from "@/components/CompareCharts";
import { getAuditById, isDatabaseConfigured, listAudits } from "@/lib/db";
import { canUseInteractiveWrites } from "@/lib/write-access";
import { currentAuditScope } from "@/lib/visitor-session";
import { ReadOnlyNotice } from "@/components/ReadOnlyNotice";
import { formatCls, formatMs, getScoreTone } from "@/lib/metrics";

interface ComparePageProps {
  searchParams: Promise<{ a?: string; b?: string }>;
}

async function CompareContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ a?: string; b?: string }>;
}) {
  await connection();
  const { a, b } = await searchParamsPromise;
  const scope = await currentAuditScope();

  const [auditA, auditB] = await Promise.all([
    a ? getAuditById(a, scope) : Promise.resolve(null),
    b ? getAuditById(b, scope) : Promise.resolve(null),
  ]);

  if (!auditA || !auditB) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-10 text-center text-sm text-zinc-400">
        Enter two URLs above or choose your own saved audits for a comparison.
      </div>
    );
  }

  const rows = [
    {
      label: "Mobile Performance",
      valA: auditA.mobileScore,
      valB: auditB.mobileScore,
      dispA: `${auditA.mobileScore}/100`,
      dispB: `${auditB.mobileScore}/100`,
      higherWins: true,
    },
    {
      label: "Desktop Performance",
      valA: auditA.desktopScore,
      valB: auditB.desktopScore,
      dispA: `${auditA.desktopScore}/100`,
      dispB: `${auditB.desktopScore}/100`,
      higherWins: true,
    },
    {
      label: "SEO Score",
      valA: auditA.seoScore,
      valB: auditB.seoScore,
      dispA: `${auditA.seoScore}/100`,
      dispB: `${auditB.seoScore}/100`,
      higherWins: true,
    },
    {
      label: "LCP (Mobile)",
      valA: auditA.lcpMs ?? 999999,
      valB: auditB.lcpMs ?? 999999,
      dispA: formatMs(auditA.lcpMs),
      dispB: formatMs(auditB.lcpMs),
      higherWins: false,
    },
    {
      label: "CLS (Mobile)",
      valA: auditA.cls ?? 99,
      valB: auditB.cls ?? 99,
      dispA: formatCls(auditA.cls),
      dispB: formatCls(auditB.cls),
      higherWins: false,
    },
    {
      label: "TTFB (Mobile)",
      valA: auditA.ttfbMs ?? 999999,
      valB: auditB.ttfbMs ?? 999999,
      dispA: formatMs(auditA.ttfbMs),
      dispB: formatMs(auditB.ttfbMs),
      higherWins: false,
    },
  ];

  const toneA = getScoreTone(auditA.mobileScore);
  const toneB = getScoreTone(auditB.mobileScore);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/30 bg-zinc-900/60 p-5">
          <div className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            Site A
          </div>
          <Link
            href={`/audits/${auditA.id}`}
            className="mt-1 block truncate text-lg font-bold text-white hover:underline"
          >
            {auditA.hostname}
          </Link>
          <p className="truncate font-mono text-xs text-zinc-500">
            {auditA.url}
          </p>
          <div className="mt-3 flex items-center gap-2 font-mono text-xs">
            <span className={`rounded-md border px-2 py-0.5 ${toneA.bg} ${toneA.border} ${toneA.text}`}>
              Mobile {auditA.mobileScore}
            </span>
            <span className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-zinc-300">
              SEO {auditA.seoScore}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-cyan-500/30 bg-zinc-900/60 p-5">
          <div className="text-xs font-mono uppercase tracking-wider text-cyan-400">
            Site B
          </div>
          <Link
            href={`/audits/${auditB.id}`}
            className="mt-1 block truncate text-lg font-bold text-white hover:underline"
          >
            {auditB.hostname}
          </Link>
          <p className="truncate font-mono text-xs text-zinc-500">
            {auditB.url}
          </p>
          <div className="mt-3 flex items-center gap-2 font-mono text-xs">
            <span className={`rounded-md border px-2 py-0.5 ${toneB.bg} ${toneB.border} ${toneB.text}`}>
              Mobile {auditB.mobileScore}
            </span>
            <span className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-zinc-300">
              SEO {auditB.seoScore}
            </span>
          </div>
        </div>
      </div>

      <CompareCharts auditA={auditA} auditB={auditB} />

      <div className="overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/60">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-800 bg-zinc-950/60 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="px-4 py-3">Metric</th>
              <th className="px-4 py-3">{auditA.hostname}</th>
              <th className="px-4 py-3">{auditB.hostname}</th>
              <th className="px-4 py-3">Winner</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {rows.map((r) => {
              const aWins = r.higherWins ? r.valA > r.valB : r.valA < r.valB;
              const tie = r.valA === r.valB;
              return (
                <tr key={r.label} className="hover:bg-zinc-900/80">
                  <td className="px-4 py-3 font-medium text-zinc-200">
                    {r.label}
                  </td>
                  <td className="px-4 py-3 font-mono text-zinc-300">
                    {r.dispA}
                  </td>
                  <td className="px-4 py-3 font-mono text-zinc-300">
                    {r.dispB}
                  </td>
                  <td className="px-4 py-3">
                    {tie ? (
                      <span className="text-zinc-500">Tie</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-emerald-400">
                        <Trophy className="h-3.5 w-3.5" />
                        {aWins ? auditA.hostname : auditB.hostname}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

async function SavedAuditCompareForm({ searchParamsPromise }: {
  searchParamsPromise: Promise<{ a?: string; b?: string }>;
}) {
  await connection();
  const [{ a, b }, { audits }] = await Promise.all([searchParamsPromise, listAudits(60, await currentAuditScope())]);
  if (audits.length < 2) {
    return <p className="text-sm text-zinc-400">At least two saved audits are needed for a comparison.</p>;
  }
  const options = audits.map((audit) => (
    <option key={audit.id} value={audit.id}>
      {audit.hostname} · Mobile {audit.mobileScore} · {new Date(audit.createdAt).toLocaleDateString("en-US")}
    </option>
  ));
  const first = audits.some((audit) => audit.id === a) ? a : audits[0].id;
  const second = audits.some((audit) => audit.id === b) ? b : audits.find((audit) => audit.id !== first)?.id;
  return (
    <form method="GET" action="/compare" className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-xs text-zinc-300">
          Saved audit A
          <select name="a" defaultValue={first} required className="block w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-3 text-sm text-zinc-100">{options}</select>
        </label>
        <label className="space-y-1 text-xs text-zinc-300">
          Saved audit B
          <select name="b" defaultValue={second} required className="block w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-3 text-sm text-zinc-100">{options}</select>
        </label>
      </div>
      <button type="submit" className="rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-zinc-950">Compare saved reports</button>
    </form>
  );
}

export default function ComparePage({ searchParams }: ComparePageProps) {
  const backend = isDatabaseConfigured() ? "prisma" : "local";

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <Navbar storageBackend={backend} />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <GitCompare className="h-5 w-5 text-cyan-400" />
              <h1 className="text-xl font-bold text-white">
                Competitor &amp; Side-by-Side Comparison
              </h1>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Dashboard
            </Link>
          </div>
          <CompareForm />
          {!canUseInteractiveWrites() && <ReadOnlyNotice />}
          <Suspense fallback={<p className="text-sm text-zinc-400">Loading your saved audits…</p>}>
            <SavedAuditCompareForm searchParamsPromise={searchParams} />
          </Suspense>
        </div>

        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
          }
        >
          <CompareContent searchParamsPromise={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
