import { cookies } from "next/headers";
import { canUseInteractiveWrites } from "./write-access";
import { newVisitorToken, visitorScopeFromToken, VISITOR_COOKIE, type AuditScope } from "./visitor-scope";

export async function currentAuditScope(): Promise<AuditScope> {
  if (canUseInteractiveWrites()) return undefined;
  const jar = await cookies();
  return visitorScopeFromToken(jar.get(VISITOR_COOKIE)?.value);
}

// Only server actions may create a session. The visitor never supplies an owner ID.
export async function createAuditScope(): Promise<string | undefined> {
  if (canUseInteractiveWrites()) return undefined;
  const jar = await cookies();
  const current = visitorScopeFromToken(jar.get(VISITOR_COOKIE)?.value);
  if (current) return current;
  const token = newVisitorToken();
  jar.set(VISITOR_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: 30 * 24 * 60 * 60,
  });
  return visitorScopeFromToken(token)!;
}
