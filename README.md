# PulseMetrics

**PulseMetrics** is a Web Performance, Core Web Vitals, Technical SEO, and AEO/GEO Audit Dashboard built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Neon PostgreSQL**.

---

## Features

- **Google PageSpeed Insights (Mobile & Desktop)**
  - Server Action-powered URL audits querying Lighthouse v5 in parallel for Mobile and Desktop.
  - Tracks Performance, SEO, Accessibility, and Best Practices scores plus Core Web Vitals (`LCP`, `CLS`, `FCP`, `INP`, `TTFB`).
  - Automatic fallback to **Live HTML Meta + Demo Lighthouse** if Google's shared unauthenticated quota is exceeded.
- **SSR + React Suspense Streaming**
  - Standard saved reports (`/audits/[id]`) and live-streamed audits (`/audits/live?url=...`) using Next.js Cache Components (`cacheComponents: true`) and `<Suspense>` boundaries.
- **Multi-Page SEO & Duplicate Detection**
  - Crawls the entry page plus up to 15 discovered internal routes (via `<a href>`, `/sitemap.xml`, and client-side SPA JS bundles).
  - Audits tag coverage (`<title>`, `meta[description]`, `link[canonical]`, `meta[robots]`, `og:*`, `twitter:card`, `<h1>`, `img[alt]`, `JSON-LD`) and flags duplicate `<title>` and `meta[description]` tags across pages.
- **AEO & GEO Readiness + File Generator**
  - Checks `/llms.txt`, AI crawler access (`GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`), Schema.org entity/FAQ JSON-LD, question-style headings, and structured lists/tables.
  - One-click generator to copy or download `llms.txt` and `sitemap.xml` built from crawled routes.
- **Security Headers & Crawl Health**
  - Audits `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`, plus `robots.txt`, `sitemap.xml`, and broken links (`4xx`/`5xx`).
- **Historical Trends, Comparison & Monitors**
  - **Historical Trends & Before/After Diff**: Recharts `LineChart` and score/LCP deltas across runs for the same domain.
  - **Multi-Run History Drawer**: Deduplicated project history on `/` with a drawer to inspect all past snapshots.
  - **Side-by-Side Comparison (`/compare`)**: Head-to-head comparison of any two URLs.
  - **Scheduled Monitors (`/monitors`)**: Track domains with a `daily`/`weekly` schedule, minimum mobile score threshold, and Slack/Discord webhook alerts.
- **Exports, Dynamic OG Cards & AI Fix Prompts**
  - Export reports as `.MD`, `.JSON`, or Print/PDF.
  - Dynamic 1200×630 PNG Open Graph report cards via `next/og` (`/api/og?id=<auditId>`).
  - Context-aware **AI Solution Prompts** accordion generating copy-ready fix prompts for detected issues.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Server Actions, Cache Components)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4 (iOS Dark Vibrancy UI)
- **Charts**: Recharts
- **Database**: Neon PostgreSQL (`@neondatabase/serverless`) with automatic local JSON fallback (`.pulsemetrics-data/`)
- **OG Images**: `next/og` (`ImageResponse`)

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create or update `.env.local` in the project root:

```env
# Google PageSpeed Insights API key (25,000 queries/day free from Google Cloud Console)
PAGESPEED_API_KEY="your_google_pagespeed_api_key"

# Neon PostgreSQL connection string (optional; falls back to .pulsemetrics-data/ if unset)
DATABASE_URL="postgresql://user:password@ep-....aws.neon.tech/neondb?sslmode=require"

# Private bearer token (minimum 32 random characters) for POST /api/audit and POST /api/monitors/run
# PULSEMETRICS_API_TOKEN="replace_with_a_random_private_token"
# Enable interactive writes only in a local development environment:
# PULSEMETRICS_ALLOW_LOCAL_WRITES=1
```

### 3. Database Schema

The `Audit` and `Monitor` tables are defined in `prisma/schema.prisma`. If you are using Neon without running Prisma migrations, create the tables using the schema columns (`Audit` and `Monitor`) or via Neon SQL. When `DATABASE_URL` is not configured, PulseMetrics automatically persists data in `.pulsemetrics-data/`.

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Typecheck, Lint & Production Build

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

---

## API Endpoints

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/audit` | `POST` | Run an audit via JSON `{ "url": "...", "minMobileScore": 80, "minSeoScore": 85 }`. Returns `422` if thresholds fail (CI/CD gate). |
| `/api/monitors/run` | `POST` | Execute all saved monitors and trigger webhooks on threshold alerts. |
| `/api/og?id=<id>` | `GET` | Generate a 1200×630 PNG Open Graph share card for an audit. |
| `/api/health` | `GET` | Check storage backend (`prisma` vs `local-json-fallback`) and `PAGESPEED_API_KEY` status. |

---

## Project Structure

```text
src/
├── app/
│   ├── actions.ts              # Server Actions (audits, comparison, monitors)
│   ├── api/
│   │   ├── audit/route.ts      # CI/CD audit endpoint
│   │   ├── health/route.ts     # Health check endpoint
│   │   ├── monitors/run/       # Cron endpoint for monitors
│   │   └── og/route.tsx        # Dynamic next/og image route
│   ├── audits/[id]/page.tsx    # Saved audit report (SSR + Suspense)
│   ├── audits/live/page.tsx    # Live streaming SSR audit route
│   ├── compare/page.tsx        # Side-by-side site comparison
│   ├── monitors/page.tsx       # Scheduled monitors & alerts
│   └── page.tsx                # Main dashboard & audit history
├── components/
│   ├── AeoGeoCard.tsx          # AEO/GEO readiness checks
│   ├── AuditForm.tsx           # URL audit form
│   ├── AuditHistoryList.tsx    # Deduplicated project history
│   ├── AuditReportView.tsx     # Tabbed report view
│   ├── ChartsPanel.tsx         # Recharts score & vital bar charts
│   ├── CoreWebVitalsGrid.tsx   # LCP, CLS, FCP, INP, TTFB cards
│   ├── HistoricalTrendCard.tsx # Recharts trend LineChart & diffs
│   ├── MetaPreviewCard.tsx     # Sticky social card preview & meta tags
│   ├── OpportunitiesList.tsx   # Lighthouse fixes & diagnostics
│   ├── ProjectHistoryDrawer.tsx# Multi-run history modal
│   ├── ScoreGauge.tsx          # SVG circular score gauges
│   ├── SecurityAndCrawlCard.tsx# Security headers, robots, broken links
│   ├── SeoFilesGeneratorCard.tsx# llms.txt & sitemap.xml generator
│   ├── SeoReportSection.tsx    # Multi-page tag & duplicate report
│   └── SolutionPromptsAccordion.tsx # Copyable AI fix prompts
└── lib/
    ├── audit-runner.ts         # Parallel audit orchestrator
    ├── db.ts                   # Neon Postgres + local JSON fallback
    ├── meta-extractor.ts       # Multi-page HTML/SPA/AEO/security crawler
    ├── metrics.ts              # Threshold ratings & formatters
    ├── pagespeed.ts            # Google PageSpeed Insights v5 client
    └── types.ts                # Shared TypeScript interfaces
```

---

## Deploying to Vercel

1. Push the repository to GitHub (`.env.local` is gitignored).
2. Import the project at [vercel.com/new](https://vercel.com/new).
3. Add `DATABASE_URL` and `PAGESPEED_API_KEY` (and a strong `PULSEMETRICS_API_TOKEN` if private automation is needed) in **Project Settings → Environment Variables**.
4. Deploy.

## Public demo privacy and security

Visitors can run audits and compare websites, but each browser receives a random, HTTP-only session cookie on its first search. Only audit records assigned to that session can be listed, opened by ID, compared, or turned into OG cards. Existing unassigned records and private monitoring results are hidden from visitors; no database records are deleted or migrated. A new browser, incognito window, or cleared cookie starts with empty history. Browser sessions last up to 30 days. Reports are private to that browser and are not public share links.

New visitor audit IDs contain a hash-derived session prefix; the random session cookie itself is never stored in the database or returned to client JavaScript. Public visitor writes require working database storage in production rather than temporary shared JSON storage.

Public deletion, scheduled monitor management, and direct GET-triggered live audits are disabled on the server. For private local owner access, set PULSEMETRICS_ALLOW_LOCAL_WRITES=1 and run npm run dev. This flag never enables anonymous production writes.

Both private write-capable API routes, POST /api/audit and POST /api/monitors/run, require a server-only PULSEMETRICS_API_TOKEN of at least 32 random characters, sent in an Authorization: Bearer <token> header. Missing, invalid or unconfigured tokens receive HTTP 401. Existing CI and monitor jobs must use the header.

Run npm run test:security to verify permissions and session isolation.
