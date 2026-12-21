import assert from "node:assert/strict";
import { test } from "node:test";
import nextConfig from "../next.config";
import { createTtlCache } from "../src/lib/anime-cache";
import { hasSupabaseAuthCookieInHeader } from "../src/lib/supabase/cookies";
import { config as proxyConfig } from "../src/proxy";

function matchesNextPathPattern(pattern: string, pathname: string): boolean {
  // Next.js matcher pattern `/foo/:path*` matches `/foo` and `/foo/...`
  if (pattern.endsWith("/:path*")) {
    const prefix = pattern.slice(0, -"/:path*".length);
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
  }
  const regex = new RegExp(`^${pattern}$`);
  return regex.test(pathname);
}

function matchesAnyProxyPattern(patterns: readonly string[], pathname: string): boolean {
  return patterns.some((pattern) => matchesNextPathPattern(pattern, pathname));
}

test("hasSupabaseAuthCookieInHeader detects auth cookies in document.cookie strings", () => {
  assert.equal(hasSupabaseAuthCookieInHeader(""), false);
  assert.equal(hasSupabaseAuthCookieInHeader("theme=dark; locale=ja"), false);
  assert.equal(
    hasSupabaseAuthCookieInHeader("sb-proj-auth-token-code-verifier=verifier123"),
    false,
  );
  assert.equal(
    hasSupabaseAuthCookieInHeader("custom_sb-proj-auth-token=fake"),
    false,
  );
  assert.equal(
    hasSupabaseAuthCookieInHeader("theme=dark; sb-proj-auth-token=base64==; foo=bar"),
    true,
  );
  assert.equal(
    hasSupabaseAuthCookieInHeader("sb-proj-auth-token.0=chunk0; sb-proj-auth-token.1=chunk1"),
    true,
  );
});

test("proxy matcher only intercepts authenticated SSR pages and skips public/ISR/API routes", () => {
  const patterns = proxyConfig.matcher;

  for (const authPath of ["/my-votes", "/my-votes/detail", "/mypage", "/login", "/link"]) {
    assert.equal(
      matchesAnyProxyPattern(patterns, authPath),
      true,
      `Expected proxy matcher to cover ${authPath}`,
    );
  }

  for (const skippedPath of [
    "/",
    "/seasons/2026-winter",
    "/results",
    "/results/550e8400-e29b-41d4-a716-446655440000",
    "/privacy",
    "/api/annict-userinfo",
    "/api/og",
    "/api/og/results",
    "/api/og-image",
    "/auth/callback",
    "/auth/confirm",
    "/robots.txt",
    "/icon",
    "/apple-icon",
    "/unknown-bot-probe",
  ]) {
    assert.equal(
      matchesAnyProxyPattern(patterns, skippedPath),
      false,
      `Expected proxy matcher to skip ${skippedPath}`,
    );
  }
});

test("createTtlCache caches definitive values including null and expires after TTL", async () => {
  let now = 1_000;
  let calls = 0;
  const cache = createTtlCache<string | null>({
    maxEntries: 10,
    ttlMs: 5_000,
    now: () => now,
  });

  const first = await cache.getOrLoad("site-without-ogp", async () => {
    calls += 1;
    return null;
  });
  const second = await cache.getOrLoad("site-without-ogp", async () => {
    calls += 1;
    return "https://should-not-run.example/og.jpg";
  });

  assert.equal(first, null);
  assert.equal(second, null);
  assert.equal(calls, 1);

  now += 5_001;
  const afterExpiry = await cache.getOrLoad("site-without-ogp", async () => {
    calls += 1;
    return "https://fresh.example/og.jpg";
  });
  assert.equal(afterExpiry, "https://fresh.example/og.jpg");
  assert.equal(calls, 2);
});

test("createTtlCache deduplicates concurrent in-flight loads and never caches transient errors", async () => {
  const cache = createTtlCache<string>({ maxEntries: 10, ttlMs: 60_000 });
  let concurrentCalls = 0;

  const [a, b] = await Promise.all([
    cache.getOrLoad("season:2026-winter", async () => {
      concurrentCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return "catalog-payload";
    }),
    cache.getOrLoad("season:2026-winter", async () => {
      concurrentCalls += 1;
      return "duplicate-payload";
    }),
  ]);
  assert.equal(a, "catalog-payload");
  assert.equal(b, "catalog-payload");
  assert.equal(concurrentCalls, 1);

  let transientAttempts = 0;
  await assert.rejects(
    cache.getOrLoad("flaky-key", async () => {
      transientAttempts += 1;
      throw new Error("transient 503");
    }),
    /transient 503/,
  );

  const recovered = await cache.getOrLoad("flaky-key", async () => {
    transientAttempts += 1;
    return "recovered-value";
  });
  assert.equal(recovered, "recovered-value");
  assert.equal(transientAttempts, 2);
});

test("createTtlCache evicts oldest entry when maxEntries is exceeded", async () => {
  const cache = createTtlCache<number>({ maxEntries: 2, ttlMs: 60_000 });
  let loads = 0;
  const load = (val: number) => async () => {
    loads += 1;
    return val;
  };

  await cache.getOrLoad("k1", load(1));
  await cache.getOrLoad("k2", load(2));
  await cache.getOrLoad("k3", load(3)); // evicts k1

  assert.equal(loads, 3);
  assert.equal(await cache.getOrLoad("k2", load(20)), 2);
  assert.equal(loads, 3);
  assert.equal(await cache.getOrLoad("k1", load(10)), 10);
  assert.equal(loads, 4);
});

test("next.config rewrites legacy /results?id=<uuid> links in beforeFiles to ISR /results/:id route", async () => {
  assert.equal(typeof nextConfig.rewrites, "function");
  const rewrites = await nextConfig.rewrites!();
  assert.equal(
    Array.isArray(rewrites),
    false,
    "Rewrite must use beforeFiles so static /results page does not shadow /results?id=<uuid>",
  );
  const rules = Array.isArray(rewrites) ? [] : (rewrites.beforeFiles ?? []);
  const resultRule = rules.find(
    (rule) => rule.source === "/results" && rule.destination === "/results/:id",
  );
  assert.ok(resultRule, "Expected /results -> /results/:id rewrite rule");

  const queryCondition = resultRule.has?.find(
    (cond) => cond.type === "query" && cond.key === "id",
  );
  assert.ok(queryCondition?.value, "Expected id query capture regex");

  const uuidRegex = new RegExp(`^${queryCondition.value}$`);
  assert.match("550e8400-e29b-41d4-a716-446655440000", uuidRegex);
  assert.match("550E8400-E29B-41D4-A716-446655440000", uuidRegex);

  for (const invalid of ["", "not-a-uuid", "../seasons/2026-winter", "550e8400-e29b-41d4-a716-446655440000/extra"]) {
    assert.doesNotMatch(invalid, uuidRegex);
  }
});
