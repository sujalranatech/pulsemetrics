import { createHash, timingSafeEqual } from "node:crypto";

export const READ_ONLY_MESSAGE =
  "Owner-only action. Public visitors can run audits and view their own history.";

type Env = Record<string, string | undefined>;

/** Published builds never enable anonymous interactive mutations. */
export function canUseInteractiveWrites(env: Env = process.env): boolean {
  return env.NODE_ENV === "development" &&
    !env.VERCEL &&
    env.PULSEMETRICS_ALLOW_LOCAL_WRITES === "1";
}

export function assertInteractiveWrites(): void {
  if (!canUseInteractiveWrites()) throw new Error(READ_ONLY_MESSAGE);
}

/** Private automation is opt-in and fails closed if a token is missing/weak. */
export function hasAuthorizedApiWrite(
  authorization: string | null,
  env: Env = process.env
): boolean {
  const configured = env.PULSEMETRICS_API_TOKEN?.trim();
  if (!configured || configured.length < 32 || /\s/.test(configured)) return false;
  const match = /^Bearer[ \t]+([^\s]+)$/i.exec(authorization ?? "");
  if (!match) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(configured), digest(match[1]));
}
