"use client";

import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { CircleAlert } from "lucide-react";
import Link from "next/link";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-background px-safe">
        <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-6 py-16 text-center">
            <CircleAlert
              className="size-12 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight leading-tight md:text-3xl">
                問題が発生しました
              </h1>
              <p
                className="text-sm leading-relaxed text-muted-foreground"
                role="alert"
              >
                ページの表示に失敗しました。再試行するか、トップページへ戻ってください。
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button type="button" onClick={reset}>
                再試行
              </Button>
              <Button asChild variant="outline">
                <Link href="/">トップページへ戻る</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/my-votes" prefetch={false}>
                  投票履歴
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
