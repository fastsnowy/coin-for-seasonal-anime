import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mock, test } from "node:test";
import { runInNewContext } from "node:vm";
import { type AuthError, AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import { handleSessionHandoff, parseSessionCookieValue } from "../src/lib/session-handoff";
import vercelConfig from "../vercel.json" with { type: "json" };

const encode = (value: unknown) => `base64-${Buffer.from(JSON.stringify(value)).toString("base64url")}`;

test("session handoff accepts only Supabase session cookie values", () => {
  const tokens = { access_token: "a.b.c", refresh_token: "r" };
  assert.deepEqual(parseSessionCookieValue(encode({ ...tokens, user: { name: "日本語" } })), tokens);
  for (const value of [null, "", "base64-", "base64-%%", `${encode(tokens)}"><script>`, encode({ access_token: "a" }), encode(null), JSON.stringify(tokens)]) {
    assert.equal(parseSessionCookieValue(value), undefined);
  }
});

test("the legacy domain redirects everyone except visitors with a session", () => {
  const [{ missing }] = vercelConfig.redirects;
  const hasSession = new RegExp(`^${missing[0].value}$`);
  for (const cookie of ["sb-ref-auth-token=x", "theme=dark; sb-ref-auth-token=x; a=b", "sb-ref-auth-token.0=x; sb-ref-auth-token.1=y"]) {
    assert.match(cookie, hasSession);
  }
  for (const cookie of ["", "theme=dark", "sb-ref-auth-token-code-verifier=x", "custom_sb-ref-auth-token=x"]) {
    assert.doesNotMatch(cookie, hasSession);
  }
});

const siteOrigin = "https://site.example";
const legacyOrigin = "https://legacy.example";
const tokens = { access_token: "a.b.c", refresh_token: "r" };

async function handoff({ origin, body = new URLSearchParams({ session: encode(tokens) }), contentType, hasExistingSession = false, error = null }: {
  origin?: string;
  body?: BodyInit;
  contentType?: string;
  hasExistingSession?: boolean;
  error?: AuthError | null;
}) {
  const headers = new Headers();
  if (origin !== undefined) headers.set("origin", origin);
  if (contentType !== undefined) headers.set("content-type", contentType);
  const setSession = mock.fn(async (_session: typeof tokens) => ({ error }));
  const res = await handleSessionHandoff(
    new Request(`${siteOrigin}/auth/handoff?next=${encodeURIComponent("/my-votes?tab=1")}`, { method: "POST", headers, body }),
    {
      siteOrigin,
      legacyOrigin,
      hasExistingSession: async () => hasExistingSession,
      setSession,
      redirect: (url) => new Response(null, { status: 303, headers: { location: url } }),
    },
  );
  return { res, stored: setSession.mock.calls.map((call) => call.arguments[0]) };
}

function assertRedirectsToNext(res: Response) {
  assert.equal(res.status, 303);
  assert.equal(res.headers.get("location"), `${siteOrigin}/my-votes?tab=1`);
}

test("session handoff rejects untrusted origins", async () => {
  for (const origin of [undefined, "null", "https://evil.example", `${legacyOrigin}.evil.example`]) {
    const { res, stored } = await handoff({ origin });
    assert.equal(res.status, 403, origin);
    assert.deepEqual(stored, []);
  }
});

test("session handoff redirects when the body is not a readable form", async () => {
  for (const origin of [legacyOrigin, siteOrigin]) {
    for (const request of [
      { body: JSON.stringify({ session: encode(tokens) }), contentType: "application/json" },
      { body: new Uint8Array([1, 2, 3]) },
      { body: "broken", contentType: "multipart/form-data; boundary=x" },
      { body: new URLSearchParams({ session: "invalid" }) },
    ]) {
      const { res, stored } = await handoff({ origin, ...request });
      assertRedirectsToNext(res);
      assert.deepEqual(stored, []);
    }
  }
});

test("session handoff makes legacy-domain posts resubmit from the site origin", async () => {
  const { res, stored } = await handoff({ origin: legacyOrigin });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /^text\/html/);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const html = await res.text();
  assert.ok(html.includes(`action="/auth/handoff?next=${encodeURIComponent("/my-votes?tab=1")}"`));
  assert.ok(html.includes(`name="session" value="${encode(tokens)}"`));
  assert.deepEqual(stored, []);
});

test("session handoff never overwrites an existing session", async () => {
  const { res, stored } = await handoff({ origin: siteOrigin, hasExistingSession: true });
  assertRedirectsToNext(res);
  assert.deepEqual(stored, []);
});

test("session handoff stores the session and asks to retry only on temporary failures", async (t) => {
  t.mock.method(console, "error", () => undefined);
  for (const error of [null, new AuthApiError("invalid", 400, "refresh_token_not_found")]) {
    const { res, stored } = await handoff({ origin: siteOrigin, error });
    assertRedirectsToNext(res);
    assert.deepEqual(stored, [tokens]);
  }
  for (const error of [new AuthRetryableFetchError("unavailable", 503), new AuthApiError("slow down", 429, "over_request_rate_limit")]) {
    const { res, stored } = await handoff({ origin: siteOrigin, error });
    assert.equal(res.status, 503);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.deepEqual(stored, [tokens]);
  }
});

test("the legacy domain sends security and no-store headers on every path", () => {
  const [{ source, headers }] = vercelConfig.headers;
  assert.equal(source, "/(.*)");
  assert.deepEqual(Object.fromEntries(headers.map(({ key, value }) => [key, value])), {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  });
});

function openLegacyPage(cookie: string, protocol = "https:") {
  const html = readFileSync(new URL("../legacy-domain/handoff.html", import.meta.url), "utf8");
  const script = /<script>([\s\S]*)<\/script>/.exec(html)![1];
  const written: string[] = [];
  const form = { action: "", input: { value: "" }, append(input: { value: string }) { this.input = input; }, submit() {} };
  let replacedWith: string | undefined;
  runInNewContext(script, {
    location: { protocol, pathname: "/my-votes", search: "?tab=1", hash: "#top", replace: (url: string) => { replacedWith = url; } },
    document: {
      get cookie() { return cookie; },
      set cookie(value: string) { written.push(value); },
      createElement: (tag: string) => (tag === "form" ? form : {}),
      body: { append() {} },
    },
  });
  return { session: form.input.value, action: form.action, written, replacedWith };
}

test("the legacy page restores the session cookie like Supabase SSR", () => {
  for (const [cookie, session] of [
    ["sb-a-auth-token=base64-x", "base64-x"],
    ["sb-a-auth-token.1=y; sb-a-auth-token.0=base64-x", "base64-xy"],
    ["sb-a-auth-token.0=base64-x; sb-a-auth-token.2=z", "base64-x"],
    ["sb-a-auth-token=; sb-a-auth-token.0=base64-x", "base64-x"],
    ["sb-a-auth-token=base64-w; sb-a-auth-token.0=base64-x", "base64-w"],
    ["sb-a-auth-token.0=old; sb-b-auth-token.0=base64-x; sb-a-auth-token.1=old; sb-b-auth-token.1=y", "base64-xy"],
  ]) {
    assert.equal(openLegacyPage(cookie).session, session, cookie);
  }
  for (const cookie of ["", "valueless", "sb-a-auth-token", "=x", "sb-a-auth-token=", "sb-a-auth-token.1=y"]) {
    const page = openLegacyPage(cookie);
    assert.equal(page.replacedWith, "https://anicoy.party/my-votes?tab=1#top", cookie);
    assert.deepEqual(page.written, []);
  }
  const page = openLegacyPage("sb-a-auth-token=base64-x");
  assert.equal(page.action, `https://anicoy.party/auth/handoff?next=${encodeURIComponent("/my-votes?tab=1#top")}`);
  assert.deepEqual(page.written, ["sb-a-auth-token=base64-x; path=/; max-age=600; samesite=lax; secure"]);
  assert.doesNotMatch(openLegacyPage("sb-a-auth-token=base64-x", "http:").written[0], /secure/);
});
