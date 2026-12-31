import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { canUseInteractiveWrites, hasAuthorizedApiWrite } from "../src/lib/write-access.ts";

const privateToken = "test-only-token-not-a-real-credential-1234567890";
const env = { PULSEMETRICS_API_TOKEN: privateToken };

test("interactive writes are denied by default and in every production build", () => {
  assert.equal(canUseInteractiveWrites({}), false);
  assert.equal(canUseInteractiveWrites({ NODE_ENV: "production", PULSEMETRICS_ALLOW_LOCAL_WRITES: "1" }), false);
  assert.equal(canUseInteractiveWrites({ NODE_ENV: "development", PULSEMETRICS_ALLOW_LOCAL_WRITES: "1", VERCEL: "1" }), false);
  assert.equal(canUseInteractiveWrites({ NODE_ENV: "development" }), false);
  assert.equal(canUseInteractiveWrites({ NODE_ENV: "development", PULSEMETRICS_ALLOW_LOCAL_WRITES: "1" }), true);
});

test("both write APIs fail closed without a configured strong bearer token", () => {
  assert.equal(hasAuthorizedApiWrite(null, env), false);
  assert.equal(hasAuthorizedApiWrite("Bearer " + privateToken, {}), false);
  assert.equal(hasAuthorizedApiWrite("Bearer short", { PULSEMETRICS_API_TOKEN: "short" }), false);
  assert.equal(hasAuthorizedApiWrite("Bearer wrong-token", env), false);
  assert.equal(hasAuthorizedApiWrite(privateToken, env), false);
  assert.equal(hasAuthorizedApiWrite("Basic " + privateToken, env), false);
  assert.equal(hasAuthorizedApiWrite("Bearer " + privateToken, env), true);
  assert.equal(hasAuthorizedApiWrite("Bearer " + privateToken + " extra", env), false);
});

const source = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
test("public search and compare attach server-created session scope; private mutations are guarded", () => {
  const actions = source("src/app/actions.ts");
  assert.match(actions, /const visitorScope = await createAuditScope\(\)/);
  assert.match(actions, /runFullAudit\(normalizedUrl, \{\s*visitorScope/);
  assert.match(actions, /runFullAudit\(urlA, \{ allowSimulatedFallback: true, visitorScope/);
  assert.match(actions, /runFullAudit\(urlB, \{ allowSimulatedFallback: true, visitorScope/);
  assert.match(actions, /function createMonitorAction[\s\S]*?if \(!canUseInteractiveWrites\(\)\)/);
  for (const name of ["deleteAuditAction", "runMonitorNowAction", "deleteMonitorAction"]) {
    assert.match(actions, new RegExp("function " + name + "\\(formData: FormData\\): Promise<void> \\{\\s*assertInteractiveWrites\\(\\)"));
  }
});

test("direct live-audit URL and both API entry points enforce the server guard", () => {
  assert.match(source("src/app/audits/live/page.tsx"), /if \(!canUseInteractiveWrites\(\)\) \{[\s\S]*?return <ReadOnlyNotice/);
  for (const path of ["src/app/api/audit/route.ts", "src/app/api/monitors/run/route.ts"]) {
    const content = source(path);
    assert.match(content, /export async function POST\(request: [^)]*\) \{\s*if \(!hasAuthorizedApiWrite\(request\.headers\.get\("authorization"\)\)\)/);
  }
});


import { ownsAudit, newVisitorToken, visitorScopeFromToken } from "../src/lib/visitor-scope.ts";
test("separate browsers cannot access each other's records or legacy owner records", () => {
  const aliceToken = newVisitorToken();
  const bobToken = newVisitorToken();
  const alice = visitorScopeFromToken(aliceToken);
  const bob = visitorScopeFromToken(bobToken);
  assert.equal(aliceToken.length, 64);
  assert.notEqual(alice, aliceToken);
  assert.notEqual(alice, bob);
  assert.equal(visitorScopeFromToken("arbitrary"), null);
  assert.equal(ownsAudit(alice, alice + "-audit-1"), true);
  assert.equal(ownsAudit(alice, bob + "-audit-2"), false);
  assert.equal(ownsAudit(alice, "legacy-audit"), false);
  assert.equal(ownsAudit(null, alice + "-audit-1"), false);
  assert.equal(ownsAudit(null, "legacy-audit"), false);
  assert.equal(ownsAudit(undefined, "legacy-audit"), true);
});
test("all public report, list and comparison reads supply server session scope", () => {
  const db = source("src/lib/db.ts");
  assert.match(db, /if \(!ownsAudit\(scope, id\)\) return null/);
  assert.equal((db.match(/"id" LIKE/g) ?? []).length, 2);
  assert.match(source("src/components/AuditHistoryList.tsx"), /listAudits\(60, await currentAuditScope\(\)\)/);
  assert.match(source("src/app/audits/[id]/page.tsx"), /getAuditById\(id, scope\)/);
  assert.match(source("src/app/compare/page.tsx"), /getAuditById\(a, scope\)/);
  assert.match(source("src/app/api/og/route.tsx"), /getAuditById\(id, await currentAuditScope\(\)\)/);
  assert.match(source("src/app/monitors/page.tsx"), /if \(!canWrite\) return/);
});
