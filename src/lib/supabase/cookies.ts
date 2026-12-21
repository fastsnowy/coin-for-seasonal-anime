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

/** `document.cookie` 形式のヘッダー文字列から Supabase 認証トークン Cookie の有無を判定する */
export function hasSupabaseAuthCookieInHeader(cookieHeader: string): boolean {
  if (!cookieHeader) return false;
  const cookies: { name: string }[] = [];
  for (const entry of cookieHeader.split(";")) {
    const separatorIndex = entry.indexOf("=");
    const rawName = separatorIndex === -1 ? entry : entry.slice(0, separatorIndex);
    const name = rawName.trim();
    if (name) {
      cookies.push({ name });
    }
  }
  return hasSupabaseAuthCookie(cookies);
}
