import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { ownsAudit, type AuditScope } from "./visitor-scope";
import type {
  AuditRecord,
  MetaTagsResult,
  MonitorRecord,
  StrategyAudit,
} from "./types";

const LOCAL_DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), ".pulsemetrics-data")
  : path.join(process.cwd(), ".pulsemetrics-data");
const LOCAL_AUDITS_FILE = path.join(LOCAL_DATA_DIR, "audits.json");
const LOCAL_MONITORS_FILE = path.join(LOCAL_DATA_DIR, "monitors.json");

const PLACEHOLDER_DB_URLS = new Set([
  "postgresql://user:password@localhost:5432/pulsemetrics",
  "postgres://user:password@localhost:5432/pulsemetrics",
]);

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  if (PLACEHOLDER_DB_URLS.has(url)) return false;
  if (url.includes("user:password@localhost")) return false;
  return true;
}

function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || !isDatabaseConfigured()) return null;
  return neon(url);
}

interface DbAuditRow {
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
  mobileJson: unknown;
  desktopJson: unknown;
  metaJson: unknown;
  createdAt: Date | string;
}

interface DbMonitorRow {
  id: string;
  url: string;
  hostname: string;
  interval: string;
  minScore: number;
  webhookUrl: string | null;
  lastCheckedAt: Date | string | null;
  lastMobileScore: number | null;
  lastAuditId: string | null;
  status: string;
  createdAt: Date | string;
}

function toIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString();
}

function mapAuditRow(row: DbAuditRow): AuditRecord {
  return {
    id: row.id,
    url: row.url,
    hostname: row.hostname,
    mobileScore: Number(row.mobileScore),
    desktopScore: Number(row.desktopScore),
    seoScore: Number(row.seoScore),
    accessibilityScore: Number(row.accessibilityScore),
    bestPracticesScore: Number(row.bestPracticesScore),
    lcpMs: row.lcpMs !== null ? Number(row.lcpMs) : null,
    cls: row.cls !== null ? Number(row.cls) : null,
    fcpMs: row.fcpMs !== null ? Number(row.fcpMs) : null,
    inpMs: row.inpMs !== null ? Number(row.inpMs) : null,
    ttfbMs: row.ttfbMs !== null ? Number(row.ttfbMs) : null,
    mobile: row.mobileJson as StrategyAudit,
    desktop: row.desktopJson as StrategyAudit,
    meta: row.metaJson as MetaTagsResult,
    createdAt: toIso(row.createdAt),
    storageBackend: "prisma",
  };
}

function mapMonitorRow(row: DbMonitorRow): MonitorRecord {
  return {
    id: row.id,
    url: row.url,
    hostname: row.hostname,
    interval: row.interval === "weekly" ? "weekly" : "daily",
    minScore: Number(row.minScore),
    webhookUrl: row.webhookUrl,
    lastCheckedAt: row.lastCheckedAt ? toIso(row.lastCheckedAt) : null,
    lastMobileScore:
      row.lastMobileScore !== null ? Number(row.lastMobileScore) : null,
    lastAuditId: row.lastAuditId,
    status:
      row.status === "ok" || row.status === "alert" ? row.status : "pending",
    createdAt: toIso(row.createdAt),
  };
}

async function readLocalAudits(): Promise<AuditRecord[]> {
  try {
    const raw = await fs.readFile(LOCAL_AUDITS_FILE, "utf8");
    const parsed = JSON.parse(raw) as AuditRecord[];
    return Array.isArray(parsed)
      ? parsed.map((item) => ({ ...item, storageBackend: "local" as const }))
      : [];
  } catch {
    return [];
  }
}

async function writeLocalAudits(audits: AuditRecord[]): Promise<void> {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.writeFile(
    LOCAL_AUDITS_FILE,
    JSON.stringify(audits, null, 2),
    "utf8"
  );
}

export type NewAuditInput = Omit<
  AuditRecord,
  "id" | "createdAt" | "storageBackend"
>;

export async function saveAudit(input: NewAuditInput, visitorScope?: string): Promise<AuditRecord> {
  const randomId = crypto.randomUUID().replace(/-/g, "");
  const id = visitorScope ? visitorScope + "-" + randomId : randomId.slice(0, 16);
  const sql = getSql();

  if (sql) {
    try {
      const rows = (await sql`
        INSERT INTO "Audit" (
          "id", "url", "hostname", "mobileScore", "desktopScore", "seoScore",
          "accessibilityScore", "bestPracticesScore", "lcpMs", "cls", "fcpMs",
          "inpMs", "ttfbMs", "mobileJson", "desktopJson", "metaJson"
        ) VALUES (
          ${id}, ${input.url}, ${input.hostname}, ${input.mobileScore},
          ${input.desktopScore}, ${input.seoScore}, ${input.accessibilityScore},
          ${input.bestPracticesScore}, ${input.lcpMs}, ${input.cls},
          ${input.fcpMs}, ${input.inpMs}, ${input.ttfbMs},
          ${JSON.stringify(input.mobile)}::jsonb,
          ${JSON.stringify(input.desktop)}::jsonb,
          ${JSON.stringify(input.meta)}::jsonb
        )
        RETURNING *
      `) as DbAuditRow[];

      if (rows[0]) {
        return mapAuditRow(rows[0]);
      }
    } catch (err) {
      console.error("[db] saveAudit Neon error:", err);
      if (visitorScope && process.env.NODE_ENV === "production") {
        throw new Error("Audit storage is temporarily unavailable. Please try again later.");
      }
      // Local development can fall back to JSON.
    }
  }

  if (visitorScope && process.env.NODE_ENV === "production") {
    throw new Error("Audit storage is temporarily unavailable. Please try again later.");
  }
  const existing = await readLocalAudits();
  const record: AuditRecord = {
    ...input,
    id,
    createdAt: new Date().toISOString(),
    storageBackend: "local",
  };
  await writeLocalAudits([record, ...existing]);
  return record;
}

export async function getAuditById(id: string, scope: AuditScope): Promise<AuditRecord | null> {
  if (!ownsAudit(scope, id)) return null;
  const sql = getSql();
  if (sql) {
    try {
      const rows = (await sql`
        SELECT * FROM "Audit" WHERE "id" = ${id} LIMIT 1
      `) as DbAuditRow[];
      if (rows[0]) return mapAuditRow(rows[0]);
    } catch {
      // Fallback to local store
    }
  }

  const existing = await readLocalAudits();
  return existing.find((item) => item.id === id) ?? null;
}

export async function listAudits(limit: number, scope: AuditScope): Promise<{
  audits: AuditRecord[];
  backend: "prisma" | "local";
}> {
  if (scope === null) return { audits: [], backend: isDatabaseConfigured() ? "prisma" : "local" };
  const sql = getSql();
  if (sql) {
    try {
      const rows = (await sql`
        SELECT * FROM "Audit" WHERE (${scope === undefined} OR "id" LIKE ${(scope ?? "") + "-%"}) ORDER BY "createdAt" DESC LIMIT ${limit}
      `) as DbAuditRow[];
      return {
        audits: rows.map(mapAuditRow),
        backend: "prisma",
      };
    } catch {
      // Fallback to local store
    }
  }

  const existing = await readLocalAudits();
  return {
    audits: existing.filter((item) => ownsAudit(scope, item.id)).slice(0, limit),
    backend: "local",
  };
}

export async function deleteAuditById(id: string): Promise<boolean> {
  const sql = getSql();
  if (sql) {
    try {
      await sql`DELETE FROM "Audit" WHERE "id" = ${id}`;
      return true;
    } catch {
      // Fallback to local store
    }
  }

  const existing = await readLocalAudits();
  const filtered = existing.filter((item) => item.id !== id);
  if (filtered.length === existing.length) return false;
  await writeLocalAudits(filtered);
  return true;
}

export async function listAuditsByHostname(
  hostname: string,
  limit: number,
  scope: AuditScope
): Promise<AuditRecord[]> {
  if (scope === null) return [];
  const sql = getSql();
  if (sql) {
    try {
      const rows = (await sql`
        SELECT * FROM "Audit"
        WHERE "hostname" = ${hostname}
          AND (${scope === undefined} OR "id" LIKE ${(scope ?? "") + "-%"})
        ORDER BY "createdAt" DESC
        LIMIT ${limit}
      `) as DbAuditRow[];
      return rows.map(mapAuditRow).reverse();
    } catch {
      // Fallback to local store
    }
  }

  const existing = await readLocalAudits();
  return existing
    .filter((item) => item.hostname === hostname && ownsAudit(scope, item.id))
    .slice(0, limit)
    .reverse();
}

async function readLocalMonitors(): Promise<MonitorRecord[]> {
  try {
    const raw = await fs.readFile(LOCAL_MONITORS_FILE, "utf8");
    const parsed = JSON.parse(raw) as MonitorRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeLocalMonitors(monitors: MonitorRecord[]): Promise<void> {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.writeFile(
    LOCAL_MONITORS_FILE,
    JSON.stringify(monitors, null, 2),
    "utf8"
  );
}

export async function listMonitors(): Promise<MonitorRecord[]> {
  const sql = getSql();
  if (sql) {
    try {
      const rows = (await sql`
        SELECT * FROM "Monitor" ORDER BY "createdAt" DESC
      `) as DbMonitorRow[];
      return rows.map(mapMonitorRow);
    } catch {
      // Fallback to local store
    }
  }
  return readLocalMonitors();
}

export async function createMonitor(input: {
  url: string;
  hostname: string;
  interval: "daily" | "weekly";
  minScore: number;
  webhookUrl: string | null;
}): Promise<MonitorRecord> {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 14);
  const sql = getSql();
  if (sql) {
    try {
      const rows = (await sql`
        INSERT INTO "Monitor" ("id", "url", "hostname", "interval", "minScore", "webhookUrl")
        VALUES (${id}, ${input.url}, ${input.hostname}, ${input.interval}, ${input.minScore}, ${input.webhookUrl})
        RETURNING *
      `) as DbMonitorRow[];
      if (rows[0]) return mapMonitorRow(rows[0]);
    } catch {
      // Fallback to local store
    }
  }

  const existing = await readLocalMonitors();
  const record: MonitorRecord = {
    id,
    url: input.url,
    hostname: input.hostname,
    interval: input.interval,
    minScore: input.minScore,
    webhookUrl: input.webhookUrl,
    lastCheckedAt: null,
    lastMobileScore: null,
    lastAuditId: null,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  await writeLocalMonitors([record, ...existing]);
  return record;
}

export async function updateMonitorResult(
  id: string,
  patch: {
    lastCheckedAt: string;
    lastMobileScore: number;
    lastAuditId: string;
    status: "ok" | "alert";
  }
): Promise<void> {
  const sql = getSql();
  if (sql) {
    try {
      await sql`
        UPDATE "Monitor"
        SET "lastCheckedAt" = ${patch.lastCheckedAt}::timestamp,
            "lastMobileScore" = ${patch.lastMobileScore},
            "lastAuditId" = ${patch.lastAuditId},
            "status" = ${patch.status}
        WHERE "id" = ${id}
      `;
      return;
    } catch {
      // Fallback to local store
    }
  }

  const existing = await readLocalMonitors();
  const updated = existing.map((m) => (m.id === id ? { ...m, ...patch } : m));
  await writeLocalMonitors(updated);
}

export async function deleteMonitorById(id: string): Promise<void> {
  const sql = getSql();
  if (sql) {
    try {
      await sql`DELETE FROM "Monitor" WHERE "id" = ${id}`;
      return;
    } catch {
      // Fallback to local store
    }
  }

  const existing = await readLocalMonitors();
  await writeLocalMonitors(existing.filter((m) => m.id !== id));
}
