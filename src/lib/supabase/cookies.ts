const SUPABASE_AUTH_COOKIE_PATTERN = /^sb-.+-auth-token(?:\.\d+)?$/;

/**
 * Supabase SSR が保存する認証トークン Cookie (`sb-<ref>-auth-token` およびチャンク `.0`, `.1`...) の有無を判定する。
 * PKCE の一時 Cookie (`-code-verifier`) のみの場合はセッション未確立のため含めない。
 */
export function hasSupabaseAuthCookie(
  cookies: ReadonlyArray<{ name: string }>,
): boolean {
  return cookies.some(({ name }) => SUPABASE_AUTH_COOKIE_PATTERN.test(name));
}
