import { Breadcrumb } from "@/components/breadcrumb";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { CircleAlert } from "lucide-react";
import Link from "next/link";

export function ResultsErrorPage({
  message,
  description,
  actionHref = "/",
  actionLabel = "トップページへ戻る",
}: {
  message: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-background px-safe">
        <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
          <Breadcrumb items={[{ label: "投票結果" }]} />
          <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-6 py-16 text-center">
            <CircleAlert
              className="size-12 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight leading-tight md:text-3xl">
                {message}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button asChild>
                <Link
                  href={actionHref}
                  prefetch={actionHref === "/my-votes" ? false : undefined}
                >
                  {actionLabel}
                </Link>
              </Button>
              {actionHref !== "/" && (
                <Button asChild variant="outline">
                  <Link href="/">トップページへ戻る</Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
