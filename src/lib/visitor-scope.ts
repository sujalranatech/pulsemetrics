import { createHash, randomBytes } from "node:crypto";

// Undefined is a trusted local administrator; null means no visitor session.
export type AuditScope = string | null | undefined;
export const VISITOR_COOKIE = "pulsemetrics_visitor";
export function newVisitorToken(): string {
  return randomBytes(32).toString("hex");
}
export function visitorScopeFromToken(token?: string): string | null {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return createHash("sha256").update(token).digest("hex");
}
export function ownsAudit(scope: AuditScope, id: string): boolean {
  return scope === undefined || (scope !== null && id.startsWith(scope + "-"));
}
