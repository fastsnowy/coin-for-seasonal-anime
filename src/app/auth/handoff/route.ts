import { legacyOrigin } from "@/config/constant";
import { handleSessionHandoff } from "@/lib/session-handoff";
import { getSiteOrigin } from "@/lib/site-origin";
import { hasSupabaseAuthCookie } from "@/lib/supabase/cookies";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  return handleSessionHandoff(request, {
    siteOrigin: getSiteOrigin(),
    legacyOrigin,
    hasExistingSession: async () => hasSupabaseAuthCookie((await cookies()).getAll()),
    setSession: async (session) => (await createSupabaseServerClient()).auth.setSession(session),
    redirect: (url) => NextResponse.redirect(url, 303),
  });
}
