"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, FileCode2 } from "lucide-react";
import type { AuditRecord } from "@/lib/types";

interface SeoFilesGeneratorCardProps {
  audit: AuditRecord;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function SeoFilesGeneratorCard({ audit }: SeoFilesGeneratorCardProps) {
  const [activeFile, setActiveFile] = useState<"sitemap" | "llms">("llms");
  const [copied, setCopied] = useState(false);

  const pages = useMemo(
    () => audit.meta.seoReport?.pages ?? [],
    [audit.meta.seoReport]
  );

  const sitemapXml = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    const urls =
      pages.length > 0
        ? pages
        : [{ url: audit.url, path: "/", title: audit.meta.title }];

    const entries = urls
      .map((p) => {
        const priority = p.path === "/" ? "1.0" : "0.8";
        return `  <url>\n    <loc>${escapeXml(p.url)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
      })
      .join("\n");

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`;
  }, [audit.meta.title, audit.url, pages]);

  const llmsTxt = useMemo(() => {
    const siteTitle = audit.meta.title ?? audit.hostname;
    const siteDesc =
      audit.meta.description ??
      `Official documentation and pages for ${audit.hostname}.`;

    const pageLines =
      pages.length > 0
        ? pages
            .map(
              (p) =>
                `- [${p.title ?? p.path}](${p.url})${p.description ? `: ${p.description}` : ""}`
            )
            .join("\n")
        : `- [${siteTitle}](${audit.url})`;

    return `# ${siteTitle}\n\n> ${siteDesc}\n\n## Key Pages\n${pageLines}\n`;
  }, [audit.hostname, audit.meta.description, audit.meta.title, audit.url, pages]);

  const content = activeFile === "sitemap" ? sitemapXml : llmsTxt;
  const filename = activeFile === "sitemap" ? "sitemap.xml" : "llms.txt";
  const mime =
    activeFile === "sitemap"
      ? "application/xml;charset=utf-8"
      : "text/plain;charset=utf-8";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <section className="ios-card space-y-4 rounded-[24px] p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#64d2ff]/15 text-[#64d2ff]">
            <FileCode2 className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-white">
              One-Click SEO &amp; AI File Generator
            </h3>
            <p className="text-xs text-zinc-400">
              Ready-to-deploy <code className="font-mono">llms.txt</code> and{" "}
              <code className="font-mono">sitemap.xml</code> built from{" "}
              {pages.length || 1} crawled page{pages.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-white/[0.08] bg-black/50 p-1">
            <button
              type="button"
              onClick={() => setActiveFile("llms")}
              className={`rounded-full px-3 py-1 font-mono text-xs transition-colors ${
                activeFile === "llms"
                  ? "bg-[#3a3a3c] text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              llms.txt
            </button>
            <button
              type="button"
              onClick={() => setActiveFile("sitemap")}
              className={`rounded-full px-3 py-1 font-mono text-xs transition-colors ${
                activeFile === "sitemap"
                  ? "bg-[#3a3a3c] text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              sitemap.xml
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#2c2c2e] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#3a3a3c]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#30d158]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => downloadText(filename, content, mime)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0a84ff] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3399ff]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download</span>
          </button>
        </div>
      </div>

      <pre className="max-h-64 overflow-auto rounded-2xl border border-white/[0.08] bg-black/55 p-4 font-mono text-xs leading-relaxed text-zinc-200">
        {content}
      </pre>
    </section>
  );
}
