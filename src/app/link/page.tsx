import { getOptionalServerUser } from "@/lib/supabase/server";
import { siteName } from "@/config/constant";
import { SiteHeader } from "@/components/site-header";
import { Breadcrumb } from "@/components/breadcrumb";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AnnictOAuthButton } from "@/components/annict-oauth-button";
import { getAuthErrorMessage } from "@/lib/auth-redirect";
import { LogIn } from "lucide-react";

export const metadata: Metadata = {
  title: `アカウント連携 | ${siteName}`,
};

export default async function LinkPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const user = await getOptionalServerUser();

  const { error } = await searchParams;

  if (!user) {
    redirect(error ? `/login?error=${encodeURIComponent(error)}` : "/login");
  }

  if (!user.is_anonymous) {
    redirect("/");
  }

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-background px-safe">
        <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
          <Breadcrumb items={[{ label: "アカウント連携" }]} />

          <div className="mx-auto max-w-md pt-8">
            <div className="mb-6 space-y-2 text-center">
              <h1 className="text-2xl font-bold tracking-tight leading-tight md:text-3xl">
                アカウント連携
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Annictアカウントを連携すると、今の投票履歴を引き継いだまま別のデバイスからもアクセスできます
              </p>
            </div>

            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertDescription>
                  {error === "exchange_failed" ||
                  error === "callback_exception" ||
                  error === "auth_callback_error"
                    ? getAuthErrorMessage(error)
                    : "連携エラーが発生しました。もう一度お試しください。"}
                </AlertDescription>
              </Alert>
            )}

            <AnnictOAuthButton mode="link" />

            <div className="mt-8">
              <p className="mb-2 text-xs leading-normal text-muted-foreground">
                すでに別のデバイスでAnnictアカウントを連携済みの場合は、ログインページからログインしてください。
              </p>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center gap-2 rounded-md text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                <LogIn className="size-4" aria-hidden="true" />
                ログインページへ
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
