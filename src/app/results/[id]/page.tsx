import { RESULT_IMAGE_SIZE } from "@/app/api/og/results/image";
import { resultImagePath } from "@/app/api/og/results/summary";
import { Breadcrumb } from "@/components/breadcrumb";
import { ResultsClient } from "@/components/results-client";
import { ShareButtons } from "@/components/share-buttons";
import { SiteHeader } from "@/components/site-header";
import { siteDescription, siteName } from "@/config/constant";
import { DB_VIEWS } from "@/config/database";
import { getAnimeByIds } from "@/lib/anime-data";
import { toSeasonLabel } from "@/lib/seasons";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { voteGroupIdSchema } from "@/lib/vote-input";
import type { Metadata } from "next";
import { cache } from "react";
import { ResultsErrorPage } from "../error-page";

export const dynamicParams = true;
export const revalidate = 360;

export function generateStaticParams() {
  return [];
}

const getPublicVotesByGroupId = cache(async (rawId: string) => {
  const parsed = voteGroupIdSchema.safeParse(rawId);
  if (!parsed.success) {
    return { validId: null, data: null, error: null } as const;
  }
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from(DB_VIEWS.PUBLIC_COINS)
    .select("annict_id, coin_value, season")
    .eq("created_id", parsed.data);
  return { validId: parsed.data, data, error } as const;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { validId, data } = await getPublicVotesByGroupId(id);

  if (!validId || !data || data.length === 0) {
    return { title: `投票結果 | ${siteName}` };
  }

  const totalCoins = data.reduce(
    (acc, item) => acc + (item.coin_value ?? 0),
    0,
  );
  const title = `${toSeasonLabel(data[0]?.season)}に合計${totalCoins}枚のコインを賭けました！`;
  const image = {
    url: resultImagePath(validId, data),
    width: RESULT_IMAGE_SIZE.width,
    height: RESULT_IMAGE_SIZE.height,
    alt: title,
  };

  return {
    title: `${title} | ${siteName}`,
    openGraph: {
      title,
      description: siteDescription,
      type: "website",
      siteName,
      url: `/results/${encodeURIComponent(validId)}`,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: siteDescription,
      images: [image],
    },
  };
}

export default async function ResultDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { validId, data, error } = await getPublicVotesByGroupId(id);

  if (!validId) {
    return (
      <ResultsErrorPage
        message="投票データが見つかりませんでした"
        description="投票が削除されたか、URLが正しくない可能性があります。"
        actionHref="/my-votes"
        actionLabel="投票履歴を見る"
      />
    );
  }

  // 一時的な DB 障害を 200 OK として ISR キャッシュに保存しないよう例外を送出する
  if (error) {
    console.error("Failed to fetch public vote data", error);
    throw new Error("Failed to fetch vote data");
  }

  if (!data || data.length === 0) {
    return (
      <ResultsErrorPage
        message="投票データが見つかりませんでした"
        description="投票が削除されたか、URLが正しくない可能性があります。"
        actionHref="/my-votes"
        actionLabel="投票履歴を見る"
      />
    );
  }

  const [firstVote] = data;
  if (!firstVote?.season) {
    return (
      <ResultsErrorPage
        message="投票データが見つかりませんでした"
        description="投票が削除されたか、URLが正しくない可能性があります。"
        actionHref="/my-votes"
        actionLabel="投票履歴を見る"
      />
    );
  }

  // 同一作品への投票はまとめて1回だけ問い合わせ、表示対象作品の集計行のみ取得する
  const votedAnnictIds = [
    ...new Set(
      data
        .map((item) => item.annict_id)
        .filter((annictId): annictId is number => annictId !== null),
    ),
  ];

  const supabase = createSupabasePublicClient();
  const [{ data: coins, error: coinError }, animeList] = await Promise.all([
    votedAnnictIds.length > 0
      ? supabase
          .from(DB_VIEWS.COIN_VALUE)
          .select("annict_id, total_coin_value, uu")
          .eq("season", firstVote.season)
          .in("annict_id", votedAnnictIds)
      : Promise.resolve({ data: [], error: null }),
    votedAnnictIds.length > 0 ? getAnimeByIds(votedAnnictIds) : Promise.resolve([]),
  ]);

  if (coinError || !coins) {
    console.error("Failed to fetch total coin data", coinError);
    throw new Error("Failed to fetch total coin data");
  }

  const totalCoins = data.reduce(
    (acc, item) => acc + ((item.coin_value as number) || 0),
    0,
  );

  const seasonText = toSeasonLabel(firstVote.season);
  const shareText = `${seasonText}に合計${totalCoins}枚のコインを賭けました！ #anicoy`;

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-background px-safe">
        <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
          <Breadcrumb items={[{ label: "投票結果" }]} />

          <div className="mt-6 mb-8 space-y-2 text-center">
            <p className="text-xs font-semibold tabular-nums text-muted-foreground">
              {seasonText}
            </p>
            <h1 className="text-2xl font-bold tracking-tight leading-tight md:text-3xl">
              <span className="px-1 tabular-nums text-coin">
                {totalCoins.toLocaleString()}枚
              </span>
              のコインを賭けました
            </h1>
          </div>

          <section aria-labelledby="voted-works-heading">
            <h2 id="voted-works-heading" className="sr-only">
              投票した作品
            </h2>
            <ResultsClient
              animeList={animeList}
              coins={coins}
              votedCoins={data}
            />
          </section>

          <section
            aria-labelledby="share-result-heading"
            className="mt-12"
          >
            <div className="flex flex-col items-center gap-4">
              <h2
                id="share-result-heading"
                className="text-base font-semibold leading-snug text-foreground"
              >
                この結果をシェアする
              </h2>
              <div className="flex w-full flex-wrap items-center justify-center gap-3">
                <ShareButtons
                  shareText={shareText}
                  imageUrl={resultImagePath(validId, data)}
                />
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
