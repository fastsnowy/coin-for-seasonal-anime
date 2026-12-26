import assert from "node:assert/strict";
import { test } from "node:test";
import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError, type AuthError } from "@supabase/supabase-js";
import { ensureVoterSession, isAuthRateLimitError } from "../src/lib/supabase/voter-session";

function fakeAuth(options: { user?: object; userError?: AuthError; signInError?: AuthError }) {
  let signIns = 0;
  const auth = {
    getUser: async () => ({ data: { user: options.user ?? null }, error: options.userError ?? null }),
    signInAnonymously: async () => {
      signIns += 1;
      return { data: { user: null, session: null }, error: options.signInError ?? null };
    },
  } as unknown as Parameters<typeof ensureVoterSession>[0];
  return { auth, signIns: () => signIns };
}

test("an existing user keeps their session when voting", async () => {
  const { auth, signIns } = fakeAuth({ user: { id: "u" } });
  await ensureVoterSession(auth);
  assert.equal(signIns(), 0);
});

test("a visitor without a valid session becomes an anonymous user", async () => {
  for (const userError of [
    new AuthSessionMissingError(),
    new AuthApiError("Invalid Refresh Token", 400, "refresh_token_not_found"),
    new AuthApiError("User not found", 403, "user_not_found"),
  ]) {
    const { auth, signIns } = fakeAuth({ userError });
    await ensureVoterSession(auth);
    assert.equal(signIns(), 1);
  }
});

test("a temporary failure never replaces the existing session", async () => {
  for (const userError of [
    new AuthRetryableFetchError("network", 0),
    new AuthRetryableFetchError("unavailable", 503),
    new AuthApiError("server error", 500, undefined),
    new AuthApiError("rate limited", 429, "over_request_rate_limit"),
  ]) {
    const { auth, signIns } = fakeAuth({ userError });
    await assert.rejects(ensureVoterSession(auth), userError);
    assert.equal(signIns(), 0);
  }
});

test("a failed anonymous sign-in is reported to the caller", async () => {
  const signInError = new AuthApiError("rate limited", 429, "over_request_rate_limit");
  const { auth } = fakeAuth({ userError: new AuthSessionMissingError(), signInError });
  await assert.rejects(ensureVoterSession(auth), signInError);
});

test("only auth rate limits are shown as congestion", () => {
  assert.equal(isAuthRateLimitError(new AuthApiError("rate limited", 429, "over_request_rate_limit")), true);
  assert.equal(isAuthRateLimitError(new AuthApiError("server error", 500, undefined)), false);
  assert.equal(isAuthRateLimitError(new Error("Failed to insert vote data")), false);
});
