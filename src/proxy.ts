import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  // 未認証の閲覧リクエストでは Supabase へ問い合わせず、匿名セッションも作成しない。
  // 匿名ユーザーは投票送信時 (createVoteAction) に必要になってから作成する。
  const hasSupabaseAuthCookie = request.cookies
    .getAll()
    .some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"));
  if (!hasSupabaseAuthCookie) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          supabaseResponse = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            supabaseResponse.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  await supabase.auth.getUser();

  return supabaseResponse;
}

// api・メタデータ・公開の静的/閲覧専用ルートは匿名セッションを必要としない。
// Supabase が /api/annict-userinfo を叩くたびに匿名ユーザーが作られることも防ぐ。
export const config = {
  matcher: [
    "/((?!api/|icon|apple-icon|robots\\.txt|sitemap\\.xml|privacy(?:$|/)|results(?:$|/)|_next/static|_next/image|favicon.ico|auth/callback|auth/confirm|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
