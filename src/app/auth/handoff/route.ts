import { legacyOrigin } from "@/config/constant";
import { sanitizeNextPath } from "@/lib/auth-redirect";
import { parseSessionCookieValue } from "@/lib/session-handoff";
import { getSiteOrigin } from "@/lib/site-origin";
import { hasSupabaseAuthCookie } from "@/lib/supabase/cookies";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

/**
 * 旧ドメインのセッションを引き継ぐ。
 * 旧ドメインからの POST には SameSite=Lax の Cookie が付かず、既存セッションの有無を判定できないため、
 * 同一オリジンから送信し直させてから処理する。
 */
export async function POST(request: Request) {
  const siteOrigin = getSiteOrigin();
  const requestOrigin = request.headers.get("origin");
  if (requestOrigin !== legacyOrigin && requestOrigin !== siteOrigin) {
    return new Response(null, { status: 403 });
  }

  const next = sanitizeNextPath(new URL(request.url).searchParams.get("next"));
  const redirectToNext = () => NextResponse.redirect(`${siteOrigin}${next}`, 303);

  const cookieValue = (await request.formData()).get("session");
  const session = parseSessionCookieValue(cookieValue);
  if (!session) return redirectToNext();

  if (requestOrigin === legacyOrigin) return resubmitPage(String(cookieValue), next);

  if (hasSupabaseAuthCookie((await cookies()).getAll())) return redirectToNext();

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.setSession(session);
  if (error) {
    console.error("auth/handoff: setSession failed", { status: error.status, code: error.code });
    if (isAuthRetryableFetchError(error) || error.status === 429) {
      return new Response("投票履歴を引き継げませんでした。少し待ってから、このページを再読み込みしてください。", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
  }
  return redirectToNext();
}

function resubmitPage(cookieValue: string, next: string) {
  return new Response(
    `<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<title>Anicoy</title>
<form method="post" action="/auth/handoff?next=${encodeURIComponent(next)}">
<input type="hidden" name="session" value="${cookieValue}">
<noscript><button>投票履歴を引き継ぐ</button></noscript>
</form>
<script>document.forms[0].submit()</script>
</html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );
}
