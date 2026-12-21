import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseAuthCookie } from "@/lib/supabase/cookies";

export async function proxy(request: NextRequest) {
  // 未認証の閲覧リクエストでは Supabase へ問い合わせず、匿名セッションも作成しない。
  // 匿名ユーザーは投票送信時 (createVoteAction) に必要になってから作成する。
  if (!hasSupabaseAuthCookie(request.cookies.getAll())) {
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

// api・メタデータルートはセッション更新を必要としない。
// UserMenu を描画するページ (/results, /privacy 等) は、認証 Cookie 保有時のトークン更新漏れを防ぐため対象に残す。
export const config = {
  matcher: [
    "/((?!api/|icon|apple-icon|robots\\.txt|sitemap\\.xml|_next/static|_next/image|favicon.ico|auth/callback|auth/confirm|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
