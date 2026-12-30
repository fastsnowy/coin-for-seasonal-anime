import { getOptionalServerUser } from "@/lib/supabase/server";
import { siteName } from "@/config/constant";
import { SiteHeader } from "@/components/site-header";
import { Breadcrumb } from "@/components/breadcrumb";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AnnictOAuthButton } from "@/components/annict-oauth-button";
import { getAuthErrorMessage, sanitizeNextPath } from "@/lib/auth-redirect";
import { LinkIcon } from "lucide-react";

export const metadata: Metadata = {
  title: `ログイン | ${siteName}`,
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const user = await getOptionalServerUser();
  const params = await searchParams;
  const nextPath = sanitizeNextPath(params.next);

  if (user && !user.is_anonymous) {
    redirect(nextPath);
  }

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-background px-safe">
        <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
          <Breadcrumb items={[{ label: "ログイン" }]} />

          <div className="mx-auto max-w-md pt-8">
            <div className="mb-6 space-y-2 text-center">
              <h1 className="text-2xl font-bold tracking-tight leading-tight md:text-3xl">
                ログイン
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                連携済みのAnnictアカウントでログインします
              </p>
            </div>

            {params.error && (
              <Alert variant="destructive" className="mb-6">
                <AlertDescription>
                  {getAuthErrorMessage(params.error)}
                </AlertDescription>
              </Alert>
            )}

            <AnnictOAuthButton mode="login" nextPath={nextPath} />

            {user?.is_anonymous && (
              <div className="mt-8">
                <p className="mb-2 text-xs leading-normal text-muted-foreground">
                  まだAnnictアカウントを連携していない場合は、アカウント連携ページから現在の投票履歴を引き継ぐことができます。
                </p>
                <Link
                  href="/link"
                  className="inline-flex min-h-11 items-center gap-2 rounded-md text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  <LinkIcon className="size-4" aria-hidden="true" />
                  アカウント連携ページへ
                </Link>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
