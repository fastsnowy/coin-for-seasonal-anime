import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSessionCookieValue } from "../src/lib/session-handoff";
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
