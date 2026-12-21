import { RESULT_IMAGE_SIZE } from "@/app/api/og/results/image";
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

const resultImagePath = (id: string) => `/api/og/results?id=${encodeURIComponent(id)}`;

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
    url: resultImagePath(validId),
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
    <main className="min-h-dvh bg-background">
      <SiteHeader maxWidth="max-w-4xl" />

      <div className="container mx-auto max-w-4xl px-4 py-6 pb-20">
        <Breadcrumb items={[{ label: "投票結果" }]} />

        <div className="mt-8 mb-10 text-center space-y-2">
          <p className="text-xs font-bold text-muted-foreground tracking-widest uppercase opacity-70">
            {seasonText}
          </p>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            <span className="text-coin px-1">{totalCoins}枚</span>
            のコインを賭けました！
          </h1>
        </div>

        <ResultsClient
          animeList={animeList}
          coins={coins}
          id={validId}
          votedCoins={data}
        />

        <div className="mt-16 pt-10 border-t border-border/50">
          <div className="flex flex-col items-center gap-8">
            <div className="flex flex-col items-center gap-4 w-full">
              <p className="text-sm font-bold text-muted-foreground">
                この結果をシェアする
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <ShareButtons shareText={shareText} imageUrl={resultImagePath(validId)} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
