export type Strategy = "mobile" | "desktop";

export type VitalRating = "good" | "needs-improvement" | "poor";

export interface CoreWebVitals {
  lcpMs: number | null;
  cls: number | null;
  fcpMs: number | null;
  inpMs: number | null;
  ttfbMs: number | null;
}

export interface CategoryScores {
  performance: number;
  seo: number;
  accessibility: number;
  bestPractices: number;
}

export interface AuditOpportunity {
  id: string;
  title: string;
  description: string;
  displayValue?: string;
  savingsMs?: number;
  savingsBytes?: number;
  score: number | null;
  impact: "high" | "medium" | "low";
}

export interface AuditDiagnostic {
  id: string;
  title: string;
  displayValue?: string;
  score: number | null;
}

export interface StrategyAudit {
  strategy: Strategy;
  scores: CategoryScores;
  vitals: CoreWebVitals;
  opportunities: AuditOpportunity[];
  diagnostics: AuditDiagnostic[];
  fetchTime?: string;
}

export interface SeoIssue {
  severity: "error" | "warning" | "pass";
  label: string;
  detail: string;
}

export interface PageSeoSnapshot {
  url: string;
  path: string;
  statusCode: number;
  title: string | null;
  description: string | null;
  canonical: string | null;
  robots: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  twitterCard: string | null;
  h1Count: number;
  h1Text: string | null;
  imgTotal: number;
  imgWithoutAlt: number;
  structuredDataCount: number;
  missingTags: string[];
  missingKeywords: string[];
  presentKeywords: string[];
}

export interface TagCoverageItem {
  tag: string;
  label: string;
  presentCount: number;
  totalPages: number;
  missingPages: string[];
}

export interface KeywordCoverageItem {
  keyword: string;
  source: "user" | "auto";
  presentInTitlePages: string[];
  presentInDescPages: string[];
  presentInH1Pages: string[];
  missingOnPages: string[];
  missingInTitlePages: string[];
  missingInDescPages: string[];
  missingInH1Pages: string[];
}

export interface SecurityHeaderCheck {
  header: string;
  present: boolean;
  value: string | null;
  recommendation: string;
}

export interface BrokenLinkItem {
  url: string;
  statusCode: number;
  statusText: string;
}

export interface CrawlHealthSummary {
  robotsTxtPresent: boolean;
  robotsAllowsRoot: boolean;
  sitemapPresent: boolean;
  sitemapUrl: string | null;
  brokenLinks: BrokenLinkItem[];
  checkedLinksCount: number;
  securityHeaders: SecurityHeaderCheck[];
  securityScore: number;
}

export interface DuplicateMetaGroup {
  value: string;
  pages: string[];
}

export interface AeoGeoCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
  recommendation?: string;
}

export interface AeoGeoReport {
  score: number;
  llmsTxtPresent: boolean;
  aiBotsAllowed: boolean;
  blockedAiBots: string[];
  schemaTypes: string[];
  questionHeadingsCount: number;
  listCount: number;
  tableCount: number;
  checks: AeoGeoCheck[];
}

export interface SeoSiteReport {
  pagesCrawled: number;
  spaDetected?: boolean;
  spaRendered?: boolean;
  trackedKeywords: string[];
  pages: PageSeoSnapshot[];
  tagCoverage: TagCoverageItem[];
  keywordCoverage: KeywordCoverageItem[];
  duplicateTitles?: DuplicateMetaGroup[];
  duplicateDescriptions?: DuplicateMetaGroup[];
  aeoGeo?: AeoGeoReport;
  crawlHealth?: CrawlHealthSummary;
}

export interface MonitorRecord {
  id: string;
  url: string;
  hostname: string;
  interval: "daily" | "weekly";
  minScore: number;
  webhookUrl: string | null;
  lastCheckedAt: string | null;
  lastMobileScore: number | null;
  lastAuditId: string | null;
  status: "ok" | "alert" | "pending";
  createdAt: string;
}

export interface MetaTagsResult {
  finalUrl: string;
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
  seoIssues: SeoIssue[];
  seoReport?: SeoSiteReport;
}

export interface AuditRecord {
  id: string;
  url: string;
  hostname: string;
  mobileScore: number;
  desktopScore: number;
  seoScore: number;
  accessibilityScore: number;
  bestPracticesScore: number;
  lcpMs: number | null;
  cls: number | null;
  fcpMs: number | null;
  inpMs: number | null;
  ttfbMs: number | null;
  mobile: StrategyAudit;
  desktop: StrategyAudit;
  meta: MetaTagsResult;
  createdAt: string;
  storageBackend?: "prisma" | "local";
  isSimulatedLighthouse?: boolean;
}
