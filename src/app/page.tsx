import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { siteName } from "@/config/constant";
import { getCurrentSeason, getNextSeason } from "@/lib/seasons";
import { getJSTDate } from "@/lib/date-utils";

import { ArrowRight, Coins, Github, Info, Share2 } from "lucide-react";
import Link from "next/link";

export const revalidate = 3600;

const notices = [
  {
    date: "2026-12-27",
    title: "投票を1シーズンにつき1つに変更しました",
    desc: "投票済みのシーズンを開くと、前回の内容を編集して更新できます。",
  },
  {
    date: "2026-12-26",
    title: "サイトのURLが anicoy.party に変わりました",
    desc: "以前のURLを開くと、自動でこのサイトに移動します。",
  },
];

export default function Home() {
  const current = getCurrentSeason();
  const next = getNextSeason();
  const currentYear = getJSTDate().getFullYear();

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-background px-safe">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--coin-muted)_0%,transparent_70%)]" />
          <div className="relative mx-auto w-full max-w-5xl px-4 py-16 text-center sm:px-6 md:py-24 lg:px-8">
            <div className="mb-6 inline-flex items-center justify-center rounded-xl bg-coin-muted p-3">
              <Coins className="size-8 text-coin" aria-hidden="true" />
            </div>
            <h1 className="mb-2 text-3xl font-bold tracking-tight leading-tight text-balance md:text-4xl">
              {siteName}
            </h1>
            <p className="mb-4 text-xs leading-normal text-muted-foreground">
              (旧 coin-for-seasonal-anime)
            </p>
            <p className="mx-auto mb-8 max-w-md text-base leading-relaxed text-muted-foreground">
              気になるアニメに「コイン」を賭けて
              <br className="hidden sm:block" />
              期待度を表そう
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="w-full px-6 text-base font-semibold active:scale-[0.98] motion-reduce:active:scale-100 sm:w-auto"
              >
                <Link href={`/seasons/${currentYear}-${current.id}`}>
                  今期（{current.name}）に賭ける
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full px-6 text-base font-semibold active:scale-[0.98] motion-reduce:active:scale-100 sm:w-auto"
              >
                <Link href={`/seasons/${next.year}-${next.id}`}>
                  来期（{next.name}）に賭ける
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Notices */}
        <section
          aria-labelledby="notices-title"
          className="py-8 md:py-12"
        >
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl">
              <h2
                id="notices-title"
                className="mb-8 text-center text-xl font-semibold tracking-tight leading-snug"
              >
                お知らせ
              </h2>
              <ul className="space-y-6">
                {notices.map((notice) => (
                  <li
                    key={notice.title}
                    className="flex flex-col gap-1 sm:flex-row sm:gap-6"
                  >
                    <time
                      dateTime={notice.date}
                      className="shrink-0 text-sm tabular-nums text-muted-foreground"
                    >
                      {notice.date.replaceAll("-", "/")}
                    </time>
                    <div>
                      <h3 className="mb-1 text-base font-semibold leading-snug">
                        {notice.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {notice.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          aria-labelledby="how-it-works-title"
          className="py-8 md:py-12"
        >
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl">
              <h2
                id="how-it-works-title"
                className="mb-8 text-center text-xl font-semibold tracking-tight leading-snug"
              >
                使い方
              </h2>
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
                {[
                  {
                    icon: Coins,
                    title: "コインを賭ける",
                    desc: "気になるアニメに0〜100枚の範囲でコインを設定し、期待度を記録します。",
                  },
                  {
                    icon: Share2,
                    title: "結果をシェア",
                    desc: "投票後は専用の結果URLや画像カードを使ってSNSで共有できます。",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="space-y-3"
                  >
                    <div className="inline-flex rounded-md bg-coin-muted p-2">
                      <item.icon
                        className="size-5 text-coin"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="text-base font-semibold leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-8 text-center">
                <Button asChild variant="outline">
                  <Link href={`/seasons/${currentYear}-${current.id}`}>
                    作品一覧を開く
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Disclaimer */}
        <section
          aria-labelledby="disclaimer-title"
          className="py-8 md:py-12"
        >
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl">
              <div className="flex items-start gap-3">
                <Info
                  className="mt-1 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div>
                  <h2
                    id="disclaimer-title"
                    className="mb-1 text-base font-semibold leading-snug"
                  >
                    注意事項
                  </h2>
                  <p className="text-xs leading-normal text-muted-foreground">
                    このサイトはネタサイトです。「コイン」とは一般名称であり、実際の金融通貨等と一切関係ありません。
                    投票結果はあくまで娯楽目的であり、作品の価値を決めるものではありません。
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-background py-8 px-safe pb-safe">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/privacy"
              className="inline-flex min-h-11 items-center rounded-md px-2 text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              プライバシーポリシー
            </Link>
            <a
              href="https://github.com/fastsnowy/coin-for-seasonal-anime"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub リポジトリ"
              className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Github className="size-4" aria-hidden="true" />
            </a>
          </div>
          <p className="text-center text-xs tabular-nums text-muted-foreground">
            &copy; {getJSTDate().getFullYear()} {siteName}
          </p>
        </div>
      </footer>
    </>
  );
}
