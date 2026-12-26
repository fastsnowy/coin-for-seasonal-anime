import { type AuthError, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { z } from "zod";
import { sanitizeNextPath } from "./auth-redirect";

const sessionSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
});

const SESSION_COOKIE_VALUE = /^base64-([A-Za-z0-9_-]+)$/;

/** @supabase/ssr がセッション Cookie に保存する値からトークンを取り出す */
export function parseSessionCookieValue(value: unknown) {
  const encoded = typeof value === "string" ? SESSION_COOKIE_VALUE.exec(value)?.[1] : undefined;
  if (!encoded) return undefined;
  try {
    return sessionSchema.safeParse(JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"))).data;
  } catch {
    return undefined;
  }
}

type SessionHandoffDeps = {
  siteOrigin: string;
  legacyOrigin: string;
  hasExistingSession: () => Promise<boolean>;
  setSession: (session: z.infer<typeof sessionSchema>) => Promise<{ error: AuthError | null }>;
  redirect: (url: string) => Response;
};

/**
 * 旧ドメインのセッションを引き継ぐ。
 * 旧ドメインからの POST には SameSite=Lax の Cookie が付かず、既存セッションの有無を判定できないため、
 * 同一オリジンから送信し直させてから処理する。
 */
export async function handleSessionHandoff(request: Request, deps: SessionHandoffDeps): Promise<Response> {
  const requestOrigin = request.headers.get("origin");
  if (requestOrigin !== deps.legacyOrigin && requestOrigin !== deps.siteOrigin) {
    return new Response(null, { status: 403 });
  }

  const next = sanitizeNextPath(new URL(request.url).searchParams.get("next"));
  const redirectToNext = () => deps.redirect(`${deps.siteOrigin}${next}`);

  const form = await request.formData().catch(() => null);
  const cookieValue = form?.get("session");
  const session = parseSessionCookieValue(cookieValue);
  if (!session) return redirectToNext();

  if (requestOrigin === deps.legacyOrigin) return resubmitPage(String(cookieValue), next);

  if (await deps.hasExistingSession()) return redirectToNext();

  const { error } = await deps.setSession(session);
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
