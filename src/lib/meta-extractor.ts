import type {
  AeoGeoCheck,
  AeoGeoReport,
  BrokenLinkItem,
  CrawlHealthSummary,
  DuplicateMetaGroup,
  KeywordCoverageItem,
  MetaTagsResult,
  PageSeoSnapshot,
  SecurityHeaderCheck,
  SeoIssue,
  SeoSiteReport,
  TagCoverageItem,
} from "./types";

const MAX_INTERNAL_PAGES = 15;
const CRAWL_BATCH_SIZE = 5;

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .trim();
}

function getAttr(tag: string, attrName: string): string | null {
  const regex = new RegExp(
    `\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i"
  );
  const match = tag.match(regex);
  if (!match) return null;
  const raw = match[1] ?? match[2] ?? match[3] ?? "";
  return decodeEntities(raw);
}

function extractMetaMap(html: string): {
  byName: Map<string, string>;
  byProperty: Map<string, string>;
  charset: string | null;
} {
  const byName = new Map<string, string>();
  const byProperty = new Map<string, string>();
  let charset: string | null = null;

  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const cs = getAttr(tag, "charset");
    if (cs && !charset) charset = cs;

    const content = getAttr(tag, "content");
    if (!content) continue;

    const name = getAttr(tag, "name")?.toLowerCase();
    const property = getAttr(tag, "property")?.toLowerCase();

    if (name && !byName.has(name)) {
      byName.set(name, content);
    }
    if (property && !byProperty.has(property)) {
      byProperty.set(property, content);
    }
  }

  return { byName, byProperty, charset };
}

function extractLinkHref(html: string, relTarget: string): string | null {
  const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const rel = getAttr(tag, "rel")?.toLowerCase() ?? "";
    const tokens = rel.split(/\s+/);
    if (tokens.includes(relTarget.toLowerCase())) {
      const href = getAttr(tag, "href");
      if (href) return href;
    }
  }
  return null;
}

function resolveMaybeRelative(
  candidate: string | null,
  baseUrl: string
): string | null {
  if (!candidate) return null;
  try {
    return new URL(candidate, baseUrl).toString();
  } catch {
    return candidate;
  }
}

function extractVisibleText(html: string): string {
  return decodeEntities(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
  );
}

interface ParsedPage {
  finalUrl: string;
  path: string;
  statusCode: number;
  responseTimeMs: number;
  title: string | null;
  description: string | null;
  canonical: string | null;
  robots: string | null;
  viewport: string | null;
  charset: string | null;
  lang: string | null;
  favicon: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  ogType: string | null;
  ogUrl: string | null;
  twitterCard: string | null;
  twitterTitle: string | null;
  twitterDescription: string | null;
  twitterImage: string | null;
  h1Count: number;
  h1Texts: string[];
  imgWithoutAlt: number;
  imgTotal: number;
  structuredDataCount: number;
  metaKeywordsRaw: string | null;
  bodyTextLower: string;
  html: string;
  headers?: Record<string, string>;
}

function parseHtmlPage(
  html: string,
  finalUrl: string,
  statusCode: number,
  responseTimeMs: number,
  headers?: Record<string, string>
): ParsedPage {
  let pathname = "/";
  try {
    pathname = new URL(finalUrl).pathname || "/";
  } catch {
    pathname = "/";
  }

  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch
    ? decodeEntities(titleMatch[1].replace(/\s+/g, " "))
    : null;

  const htmlTagMatch = html.match(/<html\b[^>]*>/i);
  const lang = htmlTagMatch ? getAttr(htmlTagMatch[0], "lang") : null;

  const { byName, byProperty, charset } = extractMetaMap(html);

  const description = byName.get("description") ?? null;
  const robots = byName.get("robots") ?? null;
  const viewport = byName.get("viewport") ?? null;
  const metaKeywordsRaw = byName.get("keywords") ?? null;

  const canonical = resolveMaybeRelative(
    extractLinkHref(html, "canonical"),
    finalUrl
  );
  const favicon = resolveMaybeRelative(
    extractLinkHref(html, "icon") ?? extractLinkHref(html, "shortcut"),
    finalUrl
  );

  const ogTitle = byProperty.get("og:title") ?? null;
  const ogDescription = byProperty.get("og:description") ?? null;
  const ogImage = resolveMaybeRelative(
    byProperty.get("og:image") ?? null,
    finalUrl
  );
  const ogType = byProperty.get("og:type") ?? null;
  const ogUrl = byProperty.get("og:url") ?? null;

  const twitterCard =
    byName.get("twitter:card") ?? byProperty.get("twitter:card") ?? null;
  const twitterTitle =
    byName.get("twitter:title") ?? byProperty.get("twitter:title") ?? null;
  const twitterDescription =
    byName.get("twitter:description") ??
    byProperty.get("twitter:description") ??
    null;
  const twitterImage = resolveMaybeRelative(
    byName.get("twitter:image") ?? byProperty.get("twitter:image") ?? null,
    finalUrl
  );

  const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  const h1Texts = h1Matches
    .map((m) =>
      decodeEntities(m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " "))
    )
    .filter(Boolean)
    .slice(0, 5);

  const imgTags = html.match(/<img\b[^>]*>/gi) ?? [];
  let imgWithoutAlt = 0;
  for (const img of imgTags) {
    const alt = getAttr(img, "alt");
    if (alt === null || alt.trim() === "") {
      imgWithoutAlt += 1;
    }
  }

  const structuredDataCount = (
    html.match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>/gi) ?? []
  ).length;

  return {
    finalUrl,
    path: pathname,
    statusCode,
    responseTimeMs,
    title,
    description,
    canonical,
    robots,
    viewport,
    charset,
    lang,
    favicon,
    ogTitle,
    ogDescription,
    ogImage,
    ogType,
    ogUrl,
    twitterCard,
    twitterTitle,
    twitterDescription,
    twitterImage,
    h1Count: h1Matches.length,
    h1Texts,
    imgWithoutAlt,
    imgTotal: imgTags.length,
    structuredDataCount,
    metaKeywordsRaw,
    bodyTextLower: extractVisibleText(html).toLowerCase(),
    html,
    headers,
  };
}

function normalizeHost(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, "");
}

function isCrawlablePageUrl(resolved: URL, baseHost: string): boolean {
  if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
    return false;
  }
  if (normalizeHost(resolved.hostname) !== baseHost) return false;
  if (
    /\.(png|jpe?g|gif|svg|webp|ico|css|js|mjs|pdf|xml|json|zip|woff2?|mp4|webm)$/i.test(
      resolved.pathname
    )
  ) {
    return false;
  }
  return true;
}

function discoverInternalUrls(entryPage: ParsedPage): string[] {
  const base = new URL(entryPage.finalUrl);
  const baseHost = normalizeHost(base.hostname);
  const seenPaths = new Set<string>([base.pathname || "/"]);
  const urls: string[] = [];

  const anchorTags = entryPage.html.match(/<a\b[^>]*>/gi) ?? [];
  for (const tag of anchorTags) {
    if (urls.length >= MAX_INTERNAL_PAGES) break;
    const href = getAttr(tag, "href");
    if (!href) continue;
    if (
      href.startsWith("#") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      href.startsWith("javascript:")
    ) {
      continue;
    }

    let resolved: URL;
    try {
      resolved = new URL(href, base);
    } catch {
      continue;
    }

    if (!isCrawlablePageUrl(resolved, baseHost)) continue;

    const normalizedPath = resolved.pathname || "/";
    if (seenPaths.has(normalizedPath)) continue;
    seenPaths.add(normalizedPath);
    resolved.hash = "";
    urls.push(resolved.toString());
  }

  return urls;
}

async function discoverSitemapUrls(
  entryFinalUrl: string,
  alreadySeenPaths: Set<string>
): Promise<string[]> {
  try {
    const base = new URL(entryFinalUrl);
    const baseHost = normalizeHost(base.hostname);
    const sitemapUrl = `${base.origin}/sitemap.xml`;
    const res = await fetch(sitemapUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; PulseMetricsBot/1.0; +https://pulsemetrics.dev)",
        Accept: "application/xml,text/xml,text/plain",
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) return [];
    const xml = await res.text();
    const locMatches = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)];
    const urls: string[] = [];

    for (const match of locMatches) {
      if (urls.length >= MAX_INTERNAL_PAGES) break;
      const rawLoc = decodeEntities(match[1]);
      let resolved: URL;
      try {
        resolved = new URL(rawLoc, base);
      } catch {
        continue;
      }
      if (!isCrawlablePageUrl(resolved, baseHost)) continue;
      const normalizedPath = resolved.pathname || "/";
      if (alreadySeenPaths.has(normalizedPath)) continue;
      alreadySeenPaths.add(normalizedPath);
      resolved.hash = "";
      urls.push(resolved.toString());
    }

    return urls;
  } catch {
    return [];
  }
}

function deriveKeywords(
  _entryPage: ParsedPage,
  userKeywords?: string[]
): { keywords: string[]; source: "user" | "auto" } {
  if (userKeywords && userKeywords.length > 0) {
    const cleaned = [
      ...new Set(
        userKeywords.map((k) => k.trim().toLowerCase()).filter(Boolean)
      ),
    ].slice(0, 10);
    if (cleaned.length > 0) {
      return { keywords: cleaned, source: "user" };
    }
  }

  return { keywords: [], source: "user" };
}

function getMissingTagsForPage(page: ParsedPage): string[] {
  const missing: string[] = [];
  if (!page.title) missing.push("<title>");
  if (!page.description) missing.push("meta[description]");
  if (!page.canonical) missing.push("link[canonical]");
  if (!page.robots) missing.push("meta[robots]");
  if (!page.ogTitle) missing.push("og:title");
  if (!page.ogDescription) missing.push("og:description");
  if (!page.ogImage) missing.push("og:image");
  if (!page.twitterCard) missing.push("twitter:card");
  if (page.h1Count === 0) missing.push("<h1>");
  if (page.imgWithoutAlt > 0) missing.push("img[alt]");
  if (page.structuredDataCount === 0) missing.push("JSON-LD");
  return missing;
}

function buildSeoReport(
  pages: ParsedPage[],
  keywords: string[],
  keywordSource: "user" | "auto",
  spaDetected = false
): SeoSiteReport {
  const snapshots: PageSeoSnapshot[] = pages.map((page) => {
    const missingTags = getMissingTagsForPage(page);
    const titleLower = (page.title ?? "").toLowerCase();
    const descLower = (page.description ?? "").toLowerCase();
    const h1Lower = page.h1Texts.join(" ").toLowerCase();

    const presentKeywords: string[] = [];
    const missingKeywords: string[] = [];

    for (const kw of keywords) {
      const inPage =
        titleLower.includes(kw) ||
        descLower.includes(kw) ||
        h1Lower.includes(kw) ||
        page.bodyTextLower.includes(kw);
      if (inPage) {
        presentKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }

    return {
      url: page.finalUrl,
      path: page.path,
      statusCode: page.statusCode,
      title: page.title,
      description: page.description,
      canonical: page.canonical,
      robots: page.robots,
      ogTitle: page.ogTitle,
      ogDescription: page.ogDescription,
      ogImage: page.ogImage,
      twitterCard: page.twitterCard,
      h1Count: page.h1Count,
      h1Text: page.h1Texts[0] ?? null,
      imgTotal: page.imgTotal,
      imgWithoutAlt: page.imgWithoutAlt,
      structuredDataCount: page.structuredDataCount,
      missingTags,
      missingKeywords,
      presentKeywords,
    };
  });

  const tagChecks: Array<{
    tag: string;
    label: string;
    hasTag: (p: ParsedPage) => boolean;
  }> = [
    { tag: "<title>", label: "Page Title Tag", hasTag: (p) => Boolean(p.title) },
    {
      tag: "meta[description]",
      label: "Meta Description",
      hasTag: (p) => Boolean(p.description),
    },
    {
      tag: "link[canonical]",
      label: "Canonical Link",
      hasTag: (p) => Boolean(p.canonical),
    },
    {
      tag: "meta[robots]",
      label: "Robots Meta Tag",
      hasTag: (p) => Boolean(p.robots),
    },
    { tag: "og:title", label: "Open Graph Title", hasTag: (p) => Boolean(p.ogTitle) },
    {
      tag: "og:description",
      label: "Open Graph Description",
      hasTag: (p) => Boolean(p.ogDescription),
    },
    { tag: "og:image", label: "Open Graph Image", hasTag: (p) => Boolean(p.ogImage) },
    {
      tag: "twitter:card",
      label: "Twitter Card Tag",
      hasTag: (p) => Boolean(p.twitterCard),
    },
    { tag: "<h1>", label: "Primary H1 Heading", hasTag: (p) => p.h1Count > 0 },
    {
      tag: "img[alt]",
      label: "Image Alt Attributes",
      hasTag: (p) => p.imgWithoutAlt === 0,
    },
    {
      tag: "JSON-LD",
      label: "Schema.org JSON-LD",
      hasTag: (p) => p.structuredDataCount > 0,
    },
  ];

  const tagCoverage: TagCoverageItem[] = tagChecks.map((check) => {
    const missingPages = pages
      .filter((p) => !check.hasTag(p))
      .map((p) => p.path);
    return {
      tag: check.tag,
      label: check.label,
      presentCount: pages.length - missingPages.length,
      totalPages: pages.length,
      missingPages,
    };
  });

  const keywordCoverage: KeywordCoverageItem[] = keywords.map((kw) => {
    const presentInTitlePages: string[] = [];
    const presentInDescPages: string[] = [];
    const presentInH1Pages: string[] = [];
    const missingOnPages: string[] = [];
    const missingInTitlePages: string[] = [];
    const missingInDescPages: string[] = [];
    const missingInH1Pages: string[] = [];

    for (const p of pages) {
      const inTitle = (p.title ?? "").toLowerCase().includes(kw);
      const inDesc = (p.description ?? "").toLowerCase().includes(kw);
      const inH1 = p.h1Texts.join(" ").toLowerCase().includes(kw);
      const inBody = p.bodyTextLower.includes(kw);

      if (inTitle) presentInTitlePages.push(p.path);
      else missingInTitlePages.push(p.path);

      if (inDesc) presentInDescPages.push(p.path);
      else missingInDescPages.push(p.path);

      if (inH1) presentInH1Pages.push(p.path);
      else missingInH1Pages.push(p.path);

      if (!inTitle && !inDesc && !inH1 && !inBody) {
        missingOnPages.push(p.path);
      }
    }

    return {
      keyword: kw,
      source: keywordSource,
      presentInTitlePages,
      presentInDescPages,
      presentInH1Pages,
      missingOnPages,
      missingInTitlePages,
      missingInDescPages,
      missingInH1Pages,
    };
  });

  const titleGroups = new Map<string, { value: string; pages: string[] }>();
  const descGroups = new Map<string, { value: string; pages: string[] }>();

  for (const p of pages) {
    if (p.title) {
      const key = p.title.trim().toLowerCase();
      const existing = titleGroups.get(key) ?? { value: p.title.trim(), pages: [] };
      existing.pages.push(p.path);
      titleGroups.set(key, existing);
    }
    if (p.description) {
      const key = p.description.trim().toLowerCase();
      const existing = descGroups.get(key) ?? {
        value: p.description.trim(),
        pages: [],
      };
      existing.pages.push(p.path);
      descGroups.set(key, existing);
    }
  }

  const duplicateTitles: DuplicateMetaGroup[] = [...titleGroups.values()].filter(
    (g) => g.pages.length > 1
  );
  const duplicateDescriptions: DuplicateMetaGroup[] = [
    ...descGroups.values(),
  ].filter((g) => g.pages.length > 1);

  return {
    pagesCrawled: pages.length,
    spaDetected,
    trackedKeywords: keywords,
    pages: snapshots,
    tagCoverage,
    keywordCoverage,
    duplicateTitles,
    duplicateDescriptions,
  };
}

async function discoverSpaRoutesFromScripts(
  entryPage: ParsedPage,
  alreadySeenPaths: Set<string>
): Promise<string[]> {
  try {
    const base = new URL(entryPage.finalUrl);
    const baseHost = normalizeHost(base.hostname);
    const scriptTags = entryPage.html.match(/<script\b[^>]*>/gi) ?? [];
    const scriptUrls: string[] = [];

    for (const tag of scriptTags) {
      const src = getAttr(tag, "src");
      if (!src) continue;
      try {
        const resolved = new URL(src, base);
        if (normalizeHost(resolved.hostname) === baseHost) {
          scriptUrls.push(resolved.toString());
        }
      } catch {
        continue;
      }
    }

    const routes: string[] = [];
    for (const scriptUrl of scriptUrls.slice(0, 3)) {
      if (routes.length >= MAX_INTERNAL_PAGES) break;
      const res = await fetch(scriptUrl, {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) continue;
      const js = await res.text();
      if (js.length > 2_500_000) continue;

      const routeMatches = [
        ...js.matchAll(
          /["'](\/[a-z][a-z0-9-]{2,24}(?:\/[a-z0-9-]{2,24})?)["']/g
        ),
      ];
      for (const m of routeMatches) {
        if (routes.length >= MAX_INTERNAL_PAGES) break;
        const candidatePath = m[1];
        if (
          /^\/(assets|api|_next|v1|v2|fonts|images|img|css|js|static|node_modules|favicon|manifest|robots|sitemap)(?:\/|$)/i.test(
            candidatePath
          ) ||
          candidatePath.includes("/:") ||
          /\.(js|css|png|jpg|jpeg|svg|webp|ico|woff2?|json)$/i.test(
            candidatePath
          )
        ) {
          continue;
        }
        if (alreadySeenPaths.has(candidatePath)) continue;
        alreadySeenPaths.add(candidatePath);
        routes.push(`${base.origin}${candidatePath}`);
      }
    }

    return routes;
  } catch {
    return [];
  }
}

async function fetchSingleHtml(
  url: string,
  timeoutMs = 10000
): Promise<ParsedPage> {
  const startedAt = Date.now();
  const response = await fetch(url, {
    method: "GET",
    redirect: "follow",
    cache: "no-store",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; PulseMetricsBot/1.0; +https://pulsemetrics.dev)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(timeoutMs),
  });

  const responseTimeMs = Date.now() - startedAt;
  const finalUrl = response.url || url;
  const html = await response.text();
  const headers: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });
  return parseHtmlPage(html, finalUrl, response.status, responseTimeMs, headers);
}

const SECURITY_HEADER_SPECS: Array<{
  header: string;
  recommendation: string;
}> = [
  {
    header: "strict-transport-security",
    recommendation:
      "Enforce HTTPS with Strict-Transport-Security (max-age=31536000; includeSubDomains).",
  },
  {
    header: "content-security-policy",
    recommendation:
      "Add a Content-Security-Policy header to mitigate XSS and unauthorized script injection.",
  },
  {
    header: "x-frame-options",
    recommendation:
      "Set X-Frame-Options: DENY or SAMEORIGIN (or CSP frame-ancestors) to prevent clickjacking.",
  },
  {
    header: "x-content-type-options",
    recommendation:
      "Set X-Content-Type-Options: nosniff to prevent MIME-type sniffing.",
  },
  {
    header: "referrer-policy",
    recommendation:
      "Set Referrer-Policy: strict-origin-when-cross-origin for privacy and analytics control.",
  },
  {
    header: "permissions-policy",
    recommendation:
      "Restrict browser features (camera, microphone, geolocation) via Permissions-Policy.",
  },
];

async function checkAeoGeoReadiness(
  entryPage: ParsedPage,
  allPages: ParsedPage[],
  robotsText: string | null
): Promise<AeoGeoReport> {
  const base = new URL(entryPage.finalUrl);

  // 1. Check /llms.txt
  let llmsTxtPresent = false;
  try {
    const llmsRes = await fetch(`${base.origin}/llms.txt`, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (llmsRes.ok) {
      const txt = await llmsRes.text();
      if (txt.trim().length > 20 && !txt.trim().startsWith("<!doctype")) {
        llmsTxtPresent = true;
      }
    }
  } catch {
    // llms.txt not present
  }

  // 2. Check AI crawler rules in robots.txt
  const aiBots = ["GPTBot", "PerplexityBot", "ClaudeBot", "Google-Extended"];
  const blockedAiBots: string[] = [];
  if (robotsText) {
    for (const bot of aiBots) {
      const botRegex = new RegExp(
        `User-agent:\\s*${bot}[\\s\\S]*?Disallow:\\s*/\\s*$`,
        "im"
      );
      if (botRegex.test(robotsText)) {
        blockedAiBots.push(bot);
      }
    }
  }
  const aiBotsAllowed = blockedAiBots.length === 0;

  // 3. Extract Schema.org @type values from JSON-LD across crawled pages
  const schemaTypeSet = new Set<string>();
  for (const p of allPages) {
    const ldMatches = [
      ...p.html.matchAll(
        /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
      ),
    ];
    for (const m of ldMatches) {
      const typeMatches = [...m[1].matchAll(/"@type"\s*:\s*"([^"]+)"/g)];
      for (const tm of typeMatches) {
        schemaTypeSet.add(tm[1]);
      }
    }
  }
  const schemaTypes = [...schemaTypeSet];

  // 4. Question-style headings, lists, and tables on entry + crawled pages
  let questionHeadingsCount = 0;
  let listCount = 0;
  let tableCount = 0;

  for (const p of allPages) {
    const hMatches = [
      ...p.html.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi),
    ];
    for (const hm of hMatches) {
      const heading = decodeEntities(
        hm[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
      ).trim();
      if (
        /\?$/.test(heading) ||
        /^(what|how|why|when|where|which|can|does|is|are)\b/i.test(heading)
      ) {
        questionHeadingsCount += 1;
      }
    }
    listCount += (p.html.match(/<(?:ul|ol)\b/gi) ?? []).length;
    tableCount += (p.html.match(/<table\b/gi) ?? []).length;
  }

  const hasFaqOrHowTo = schemaTypes.some((t) =>
    /faqpage|howto|qapage/i.test(t)
  );
  const hasEntitySchema = schemaTypes.some((t) =>
    /organization|localbusiness|product|article|website|service/i.test(t)
  );

  const checks: AeoGeoCheck[] = [
    {
      id: "llms-txt",
      label: "/llms.txt AI Index",
      passed: llmsTxtPresent,
      detail: llmsTxtPresent
        ? "Found /llms.txt providing structured context for LLMs."
        : "No /llms.txt file detected at domain root.",
      recommendation:
        "Add a /llms.txt file summarizing your key pages, services, and canonical URLs for AI crawlers.",
    },
    {
      id: "ai-bots",
      label: "AI Crawler Access (robots.txt)",
      passed: aiBotsAllowed,
      detail: aiBotsAllowed
        ? "GPTBot, PerplexityBot, ClaudeBot, and Google-Extended are not blocked."
        : `Blocked AI bots in robots.txt: ${blockedAiBots.join(", ")}`,
      recommendation:
        "Allow GPTBot, PerplexityBot, and ClaudeBot in robots.txt if you want citations in AI answer engines.",
    },
    {
      id: "entity-schema",
      label: "Entity Schema.org JSON-LD",
      passed: hasEntitySchema,
      detail: hasEntitySchema
        ? `Detected entity schemas: ${schemaTypes.join(", ")}`
        : "No Organization, LocalBusiness, Product, or Article JSON-LD found.",
      recommendation:
        "Add Organization / Product / Service JSON-LD with sameAs links so generative engines verify your entity.",
    },
    {
      id: "faq-schema",
      label: "FAQPage / HowTo Structured Data",
      passed: hasFaqOrHowTo,
      detail: hasFaqOrHowTo
        ? "FAQPage or HowTo schema detected for direct answer extraction."
        : "No FAQPage or HowTo schema detected.",
      recommendation:
        "Add FAQPage JSON-LD on key landing/service pages so AI Overviews and Perplexity can cite Q&A pairs directly.",
    },
    {
      id: "question-headings",
      label: "Question-Based Headings (AEO)",
      passed: questionHeadingsCount >= 2,
      detail: `${questionHeadingsCount} question-style H2/H3 heading(s) found across crawled pages.`,
      recommendation:
        "Use natural-language question H2/H3 headings (e.g., 'How does...', 'What is...') followed by a concise 40–60 word answer.",
    },
    {
      id: "structured-formatting",
      label: "Scannable Lists & Comparison Tables",
      passed: listCount >= 2 || tableCount >= 1,
      detail: `Found ${listCount} list(s) and ${tableCount} table(s) across crawled pages.`,
      recommendation:
        "Use bulleted lists and HTML comparison tables so LLMs can cleanly extract facts and specs.",
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return {
    score,
    llmsTxtPresent,
    aiBotsAllowed,
    blockedAiBots,
    schemaTypes,
    questionHeadingsCount,
    listCount,
    tableCount,
    checks,
  };
}

async function checkCrawlHealth(
  entryPage: ParsedPage,
  crawledPages: ParsedPage[],
  sitemapFound: boolean
): Promise<{ health: CrawlHealthSummary; robotsText: string | null }> {
  const base = new URL(entryPage.finalUrl);
  const headers = entryPage.headers ?? {};

  const securityHeaders: SecurityHeaderCheck[] = SECURITY_HEADER_SPECS.map(
    (spec) => {
      const value = headers[spec.header] ?? null;
      return {
        header: spec.header,
        present: Boolean(value),
        value,
        recommendation: spec.recommendation,
      };
    }
  );
  const presentSecCount = securityHeaders.filter((h) => h.present).length;
  const securityScore = Math.round(
    (presentSecCount / securityHeaders.length) * 100
  );

  // Check robots.txt
  let robotsTxtPresent = false;
  let robotsAllowsRoot = true;
  let robotsText: string | null = null;
  let sitemapUrl: string | null = sitemapFound
    ? `${base.origin}/sitemap.xml`
    : null;

  try {
    const robotsRes = await fetch(`${base.origin}/robots.txt`, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (robotsRes.ok) {
      robotsTxtPresent = true;
      robotsText = await robotsRes.text();
      if (/User-agent:\s*\*[\s\S]*?Disallow:\s*\/\s*$/im.test(robotsText)) {
        robotsAllowsRoot = false;
      }
      const smMatch = robotsText.match(/^Sitemap:\s*(\S+)/im);
      if (smMatch?.[1]) {
        sitemapUrl = smMatch[1].trim();
      }
    }
  } catch {
    // robots.txt unavailable
  }

  // Check broken links among crawled pages + up to 10 unique external/anchor links
  const brokenLinks: BrokenLinkItem[] = [];
  for (const p of crawledPages) {
    if (p.statusCode >= 400 || p.statusCode === 0) {
      brokenLinks.push({
        url: p.finalUrl,
        statusCode: p.statusCode,
        statusText: p.statusCode === 0 ? "Timeout/Unreachable" : `HTTP ${p.statusCode}`,
      });
    }
  }

  const extraUrls: string[] = [];
  const seenExtra = new Set<string>(crawledPages.map((p) => p.finalUrl));
  const anchorTags = entryPage.html.match(/<a\b[^>]*>/gi) ?? [];
  for (const tag of anchorTags) {
    if (extraUrls.length >= 10) break;
    const href = getAttr(tag, "href");
    if (
      !href ||
      href.startsWith("#") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      href.startsWith("javascript:")
    ) {
      continue;
    }
    try {
      const resolved = new URL(href, base);
      if (
        (resolved.protocol === "http:" || resolved.protocol === "https:") &&
        !seenExtra.has(resolved.toString())
      ) {
        seenExtra.add(resolved.toString());
        extraUrls.push(resolved.toString());
      }
    } catch {
      continue;
    }
  }

  const linkChecks = await Promise.allSettled(
    extraUrls.map(async (u) => {
      const res = await fetch(u, {
        method: "HEAD",
        redirect: "follow",
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      return { url: u, status: res.status };
    })
  );

  for (const check of linkChecks) {
    if (check.status === "fulfilled" && check.value.status >= 400 && check.value.status !== 405) {
      brokenLinks.push({
        url: check.value.url,
        statusCode: check.value.status,
        statusText: `HTTP ${check.value.status}`,
      });
    }
  }

  return {
    health: {
      robotsTxtPresent,
      robotsAllowsRoot,
      sitemapPresent: sitemapFound || Boolean(sitemapUrl),
      sitemapUrl,
      brokenLinks,
      checkedLinksCount: crawledPages.length + extraUrls.length,
      securityHeaders,
      securityScore,
    },
    robotsText,
  };
}

export async function extractMetaTags(
  targetUrl: string,
  userKeywords?: string[]
): Promise<MetaTagsResult> {
  const entryPage = await fetchSingleHtml(targetUrl, 12000);
  const anchorUrls = discoverInternalUrls(entryPage);

  const seenPaths = new Set<string>([entryPage.path]);
  for (const u of anchorUrls) {
    try {
      seenPaths.add(new URL(u).pathname || "/");
    } catch {
      // ignore invalid URL
    }
  }

  const remainingSlots = Math.max(0, MAX_INTERNAL_PAGES - anchorUrls.length);
  const sitemapUrls =
    remainingSlots > 0
      ? (await discoverSitemapUrls(entryPage.finalUrl, seenPaths)).slice(
          0,
          remainingSlots
        )
      : [];

  const isLikelySpa =
    anchorUrls.length === 0 &&
    /<div\s+id=["'](?:root|app|__next)["'][^>]*>\s*<\/div>/i.test(
      entryPage.html
    );

  const spaUrls =
    anchorUrls.length === 0 && sitemapUrls.length === 0
      ? (await discoverSpaRoutesFromScripts(entryPage, seenPaths)).slice(
          0,
          MAX_INTERNAL_PAGES
        )
      : [];

  const internalUrls = [...anchorUrls, ...sitemapUrls, ...spaUrls].slice(
    0,
    MAX_INTERNAL_PAGES
  );

  const allPages: ParsedPage[] = [entryPage];
  for (let i = 0; i < internalUrls.length; i += CRAWL_BATCH_SIZE) {
    const batch = internalUrls.slice(i, i + CRAWL_BATCH_SIZE);
    const subResults = await Promise.allSettled(
      batch.map((u) => fetchSingleHtml(u, 6000))
    );
    for (const res of subResults) {
      if (res.status === "fulfilled" && res.value.statusCode < 400) {
        allPages.push(res.value);
      }
    }
  }

  const { keywords, source } = deriveKeywords(entryPage, userKeywords);
  const seoReport = buildSeoReport(allPages, keywords, source, isLikelySpa);
  const { health, robotsText } = await checkCrawlHealth(
    entryPage,
    allPages,
    sitemapUrls.length > 0
  );
  seoReport.crawlHealth = health;
  seoReport.aeoGeo = await checkAeoGeoReadiness(entryPage, allPages, robotsText);

  const seoIssues: SeoIssue[] = [];

  if (!entryPage.title) {
    seoIssues.push({
      severity: "error",
      label: "Missing <title> tag",
      detail: "Add a descriptive <title> between 30 and 60 characters.",
    });
  } else if (entryPage.title.length < 25 || entryPage.title.length > 65) {
    seoIssues.push({
      severity: "warning",
      label: `Title length (${entryPage.title.length} chars)`,
      detail: "Recommended length is 30–60 characters to avoid SERP truncation.",
    });
  } else {
    seoIssues.push({
      severity: "pass",
      label: "Title tag optimized",
      detail: `${entryPage.title.length} characters — within optimal 30–60 char range.`,
    });
  }

  if (!entryPage.description) {
    seoIssues.push({
      severity: "error",
      label: "Missing meta description",
      detail: "Provide a concise 70–160 character summary for search snippets.",
    });
  } else if (
    entryPage.description.length < 70 ||
    entryPage.description.length > 165
  ) {
    seoIssues.push({
      severity: "warning",
      label: `Meta description (${entryPage.description.length} chars)`,
      detail: "Aim for 70–160 characters for best search result display.",
    });
  } else {
    seoIssues.push({
      severity: "pass",
      label: "Meta description present",
      detail: `${entryPage.description.length} characters — well-sized for search snippets.`,
    });
  }

  if (!entryPage.canonical) {
    seoIssues.push({
      severity: "warning",
      label: "Missing canonical link",
      detail: 'Add <link rel="canonical"> to prevent duplicate content issues.',
    });
  } else {
    seoIssues.push({
      severity: "pass",
      label: "Canonical URL defined",
      detail: entryPage.canonical,
    });
  }

  if (!entryPage.ogTitle || !entryPage.ogDescription || !entryPage.ogImage) {
    seoIssues.push({
      severity: "warning",
      label: "Incomplete Open Graph tags",
      detail: "Set og:title, og:description, and og:image for rich social cards.",
    });
  } else {
    seoIssues.push({
      severity: "pass",
      label: "Open Graph tags complete",
      detail: "og:title, og:description, and og:image are all configured.",
    });
  }

  if (entryPage.h1Count === 0) {
    seoIssues.push({
      severity: "warning",
      label: "No <h1> heading detected",
      detail: "Include one primary <h1> heading to establish page hierarchy.",
    });
  } else if (entryPage.h1Count > 1) {
    seoIssues.push({
      severity: "warning",
      label: `Multiple <h1> headings (${entryPage.h1Count})`,
      detail: "Prefer a single primary <h1> heading per page.",
    });
  } else {
    seoIssues.push({
      severity: "pass",
      label: "Single <h1> heading",
      detail: entryPage.h1Texts[0]
        ? `"${entryPage.h1Texts[0].slice(0, 60)}"`
        : "Valid H1 structure.",
    });
  }

  if (entryPage.imgWithoutAlt > 0) {
    seoIssues.push({
      severity: "warning",
      label: `${entryPage.imgWithoutAlt} image(s) missing alt attribute`,
      detail: `${entryPage.imgWithoutAlt} of ${entryPage.imgTotal} <img> tags lack an alt attribute.`,
    });
  } else if (entryPage.imgTotal > 0) {
    seoIssues.push({
      severity: "pass",
      label: "All images have alt attributes",
      detail: `Checked ${entryPage.imgTotal} image(s).`,
    });
  }

  if (entryPage.structuredDataCount > 0) {
    seoIssues.push({
      severity: "pass",
      label: "JSON-LD structured data found",
      detail: `${entryPage.structuredDataCount} schema.org block(s) detected.`,
    });
  }

  return {
    finalUrl: entryPage.finalUrl,
    statusCode: entryPage.statusCode,
    responseTimeMs: entryPage.responseTimeMs,
    title: entryPage.title,
    description: entryPage.description,
    canonical: entryPage.canonical,
    robots: entryPage.robots,
    viewport: entryPage.viewport,
    charset: entryPage.charset,
    lang: entryPage.lang,
    favicon: entryPage.favicon,
    ogTitle: entryPage.ogTitle,
    ogDescription: entryPage.ogDescription,
    ogImage: entryPage.ogImage,
    ogType: entryPage.ogType,
    ogUrl: entryPage.ogUrl,
    twitterCard: entryPage.twitterCard,
    twitterTitle: entryPage.twitterTitle,
    twitterDescription: entryPage.twitterDescription,
    twitterImage: entryPage.twitterImage,
    h1Count: entryPage.h1Count,
    h1Texts: entryPage.h1Texts,
    imgWithoutAlt: entryPage.imgWithoutAlt,
    imgTotal: entryPage.imgTotal,
    structuredDataCount: entryPage.structuredDataCount,
    seoIssues,
    seoReport,
  };
}
