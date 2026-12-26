import { type AuthError, isAuthApiError, type SupabaseClient } from "@supabase/supabase-js";

type VoterAuth = Pick<SupabaseClient["auth"], "getUser" | "signInAnonymously">;

/** セッションがない、または無効だと確認できたか。通信障害や回数制限で確認できない場合は false */
export function isSessionRejected({ status = 0 }: AuthError): boolean {
  return status >= 400 && status < 500 && status !== 429;
}

/**
 * 投票に使うセッションを用意し、なければ匿名ユーザーを作成する。
 * 通信障害や回数制限で既存セッションを確認できないときは、投票履歴を失わないよう作成せずに例外を投げる。
 */
export async function ensureVoterSession(auth: VoterAuth): Promise<void> {
  const { data, error } = await auth.getUser();
  if (data.user) return;

  if (error && !isSessionRejected(error)) throw error;

  const { error: signInError } = await auth.signInAnonymously();
  if (signInError) throw signInError;
}

export function isAuthRateLimitError(error: unknown): boolean {
  return isAuthApiError(error) && error.status === 429;
}
