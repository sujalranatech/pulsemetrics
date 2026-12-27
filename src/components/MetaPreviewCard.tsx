import {
  AlertTriangle,
  CheckCircle2,
  ImageOff,
  Share2,
  Tag,
  XCircle,
} from "lucide-react";
import type { MetaTagsResult } from "@/lib/types";

interface MetaPreviewCardProps {
  meta: MetaTagsResult;
  hostname: string;
}

export function MetaPreviewCard({ meta, hostname }: MetaPreviewCardProps) {
  const displayTitle = meta.ogTitle ?? meta.title ?? hostname;
  const displayDesc =
    meta.ogDescription ??
    meta.description ??
    "No meta or Open Graph description detected.";
  const previewImage = meta.ogImage ?? meta.twitterImage;

  const metaRows: Array<{ label: string; value: string | null }> = [
    { label: "Title", value: meta.title },
    { label: "Description", value: meta.description },
    { label: "Canonical", value: meta.canonical },
    { label: "Robots", value: meta.robots },
    { label: "og:title", value: meta.ogTitle },
    { label: "og:description", value: meta.ogDescription },
    { label: "og:image", value: meta.ogImage },
    { label: "twitter:card", value: meta.twitterCard },
  ];

  return (
    <section className="grid items-start gap-4 lg:grid-cols-12">
      {/* Left Column: iOS Social Share Preview + SEO Checks */}
      <div className="ios-card space-y-5 rounded-[24px] p-5 lg:sticky lg:top-20 lg:col-span-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0a84ff]/15 text-[#0a84ff]">
              <Share2 className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-sm font-semibold text-white">
              Social Card Preview
            </h2>
          </div>
          {meta.statusCode > 0 && (
            <span className="rounded-full border border-white/[0.08] bg-black/50 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
              HTTP {meta.statusCode} · {meta.responseTimeMs}ms
            </span>
          )}
        </div>

        <div className="overflow-hidden rounded-[20px] border border-white/[0.08] bg-black/60">
          {previewImage ? (
            <div className="relative aspect-[1200/630] w-full overflow-hidden border-b border-white/[0.08] bg-[#1c1c1e]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewImage}
                alt={displayTitle}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 border-b border-white/[0.08] bg-gradient-to-br from-[#1c1c1e] via-[#141416] to-black text-zinc-500">
              <ImageOff className="h-6 w-6 text-zinc-600" />
              <span className="text-xs font-medium text-zinc-500">
                No og:image or twitter:image found
              </span>
            </div>
          )}

          <div className="space-y-1 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              {hostname}
            </p>
            <h3 className="line-clamp-2 text-sm font-semibold text-white">
              {displayTitle}
            </h3>
            <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
              {displayDesc}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-white/[0.07] bg-black/45 px-2 py-2.5">
            <div className="text-sm font-semibold text-white">
              {meta.h1Count}
            </div>
            <div className="text-[11px] text-zinc-500">H1 Tags</div>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-black/45 px-2 py-2.5">
            <div className="text-sm font-semibold text-white">
              {meta.imgTotal}
              {meta.imgWithoutAlt > 0 ? (
                <span className="ml-1 text-xs text-[#ff9f0a]">
                  ({meta.imgWithoutAlt} no alt)
                </span>
              ) : null}
            </div>
            <div className="text-[11px] text-zinc-500">Images</div>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-black/45 px-2 py-2.5">
            <div className="text-sm font-semibold text-white">
              {meta.structuredDataCount}
            </div>
            <div className="text-[11px] text-zinc-500">JSON-LD</div>
          </div>
        </div>
      </div>

      {/* Right Column: Extracted Tags + SEO Checks */}
      <div className="ios-card space-y-5 rounded-[24px] p-5 lg:col-span-7">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#30d158]/15 text-[#30d158]">
            <Tag className="h-3.5 w-3.5" />
          </span>
          <h2 className="text-sm font-semibold text-white">
            Extracted HTML &amp; Open Graph Tags
          </h2>
        </div>

        <dl className="divide-y divide-white/[0.08] overflow-hidden rounded-[18px] border border-white/[0.08] bg-black/45">
          {metaRows.map((row) => (
            <div
              key={row.label}
              className="grid gap-1 px-4 py-2.5 sm:grid-cols-3 sm:items-baseline sm:gap-4"
            >
              <dt className="font-mono text-xs text-zinc-400">{row.label}</dt>
              <dd className="break-words text-xs text-zinc-100 sm:col-span-2">
                {row.value ? (
                  row.value
                ) : (
                  <span className="text-zinc-600">Not found</span>
                )}
              </dd>
            </div>
          ))}
        </dl>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Page SEO Checks
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {meta.seoIssues.map((issue, idx) => (
              <div
                key={`${issue.label}-${idx}`}
                className="flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-black/45 px-3.5 py-2.5 text-xs"
              >
                {issue.severity === "pass" ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#30d158]" />
                ) : issue.severity === "warning" ? (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ff9f0a]" />
                ) : (
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ff453a]" />
                )}
                <div className="min-w-0">
                  <div className="font-medium text-zinc-100">{issue.label}</div>
                  <div className="line-clamp-2 text-[11px] text-zinc-400">
                    {issue.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
