import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Navbar } from "@/components/Navbar";
import { AuditReportView } from "@/components/AuditReportView";
import { AuditSkeleton } from "@/components/AuditSkeleton";
import { currentAuditScope } from "@/lib/visitor-session";
import {
  getAuditById,
  isDatabaseConfigured,
  listAuditsByHostname,
} from "@/lib/db";

interface AuditPageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Private Audit Report",
  robots: { index: false, follow: false },
};

async function AuditReportLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await paramsPromise;
  const scope = await currentAuditScope();
  const audit = await getAuditById(id, scope);
  if (!audit) {
    notFound();
  }
  const history = await listAuditsByHostname(audit.hostname, 12, scope);
  return <AuditReportView audit={audit} history={history} canWrite />;
}

export default function AuditDetailPage({ params }: AuditPageProps) {
  const backend = isDatabaseConfigured() ? "prisma" : "local";

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <Navbar storageBackend={backend} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<AuditSkeleton />}>
          <AuditReportLoader paramsPromise={params} />
        </Suspense>
      </main>
    </div>
  );
}
