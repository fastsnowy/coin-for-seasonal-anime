import { Breadcrumb } from "@/components/breadcrumb";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { CircleAlert } from "lucide-react";
import Link from "next/link";

export function ResultsErrorPage({
  message,
  description,
  actionHref = "/",
  actionLabel = "トップページに戻る",
}: {
  message: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <main className="min-h-dvh bg-background">
      <SiteHeader maxWidth="max-w-4xl" />
      <div className="container mx-auto max-w-4xl px-4 py-6">
        <Breadcrumb items={[{ label: "投票結果" }]} />
        <div className="flex flex-col items-center justify-center gap-6 py-24">
          <CircleAlert className="h-12 w-12 text-muted-foreground/50" aria-hidden="true" />
          <div className="space-y-2 text-center">
            <h1 className="text-xl font-bold">{message}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button asChild>
              <Link href={actionHref} prefetch={actionHref === "/my-votes" ? false : undefined}>
                {actionLabel}
              </Link>
            </Button>
            {actionHref !== "/" && (
              <Button asChild variant="outline">
                <Link href="/">トップページに戻る</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
