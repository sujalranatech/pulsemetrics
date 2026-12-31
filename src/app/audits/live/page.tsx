import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { AuditReportView } from "@/components/AuditReportView";
import { AuditSkeleton } from "@/components/AuditSkeleton";
import { runFullAudit } from "@/lib/audit-runner";
import { isDatabaseConfigured } from "@/lib/db";
import { canUseInteractiveWrites } from "@/lib/write-access";
import { ReadOnlyNotice } from "@/components/ReadOnlyNotice";

interface LiveAuditPageProps {
  searchParams: Promise<{ url?: string; keywords?: string }>;
}

async function LiveAuditStream({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ url?: string; keywords?: string }>;
}) {
  await connection();
  if (!canUseInteractiveWrites()) {
    return <ReadOnlyNotice historyLink />;
  }
  const { url, keywords: rawKeywords } = await searchParamsPromise;
  const keywords = (rawKeywords ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  if (!url) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <p className="text-sm text-zinc-300">No URL provided to stream.</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Go to Audit Form
        </Link>
      </div>
    );
  }

  let record = null;
  let errorMessage: string | null = null;

  try {
    record = await runFullAudit(url, {
      allowSimulatedFallback: true,
      keywords,
    });
  } catch (err) {
    errorMessage =
      err instanceof Error
        ? err.message
        : "Unable to complete live audit for this URL.";
  }

  if (errorMessage || !record) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-rose-200">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div className="space-y-3">
            <h1 className="text-base font-semibold">Live Audit Failed</h1>
            <p className="text-sm text-rose-200/80">
              {errorMessage ?? "Unable to complete live audit for this URL."}
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-zinc-950/60 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <AuditReportView audit={record} isLiveStream canWrite={canUseInteractiveWrites()} />;
}

export default function LiveAuditPage({ searchParams }: LiveAuditPageProps) {
  const backend = isDatabaseConfigured() ? "prisma" : "local";

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <Navbar storageBackend={backend} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<AuditSkeleton streamingUrl="target URL" />}>
          <LiveAuditStream searchParamsPromise={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
