import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Navbar } from "@/components/Navbar";
import { AuditReportView } from "@/components/AuditReportView";
import { AuditSkeleton } from "@/components/AuditSkeleton";
import {
  getAuditById,
  isDatabaseConfigured,
  listAuditsByHostname,
} from "@/lib/db";

interface AuditPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: AuditPageProps): Promise<Metadata> {
  const { id } = await params;
  const audit = await getAuditById(id);

  if (!audit) {
    return { title: "Audit Report" };
  }

  const title = `${audit.hostname} — Mobile ${audit.mobileScore} / Desktop ${audit.desktopScore}`;
  const description = `PulseMetrics performance & SEO audit for ${audit.url}. SEO ${audit.seoScore}/100.`;
  const ogImageUrl = `/api/og?id=${encodeURIComponent(audit.id)}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: ogImageUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

async function AuditReportLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await paramsPromise;
  const audit = await getAuditById(id);
  if (!audit) {
    notFound();
  }
  const history = await listAuditsByHostname(audit.hostname, 12);
  return <AuditReportView audit={audit} history={history} />;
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
