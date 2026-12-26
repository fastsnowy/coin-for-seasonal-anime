import { DeleteAccountDialog } from "@/components/delete-account-dialog";
import { Thumbnail } from "@/components/thumbnail";
import { Button } from "@/components/ui/button";
import { VoteHistoryList } from "@/components/vote-history-list";
import {
  collectVoteAnnictIds,
  getAnnictUsername,
  getUserDisplayName,
  groupVotes,
  summarizeVoteHistory,
} from "@/components/vote-history-model";
import { VotePageShell } from "@/components/vote-page-shell";
import { VoteSummaryStrip } from "@/components/vote-summary-strip";
import { siteName } from "@/config/constant";
import { DB_TABLES } from "@/config/database";
import { getAnimeMapByIds } from "@/lib/anime-data";
import {
  createSupabaseServerClient,
  getOptionalServerUser,
} from "@/lib/supabase/server";
import { ArrowRight, ChevronRight, Coins, UserCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: `マイページ | ${siteName}`,
};

const RECENT_VOTE_COUNT = 5;

export default async function MyPage() {
  const user = await getOptionalServerUser();

  if (!user || user.is_anonymous) {
    redirect("/login?next=/mypage");
  }

  const supabase = await createSupabaseServerClient();

  const displayName = getUserDisplayName(user);
  const annictUsername = getAnnictUsername(user);
  const avatarUrl = (user.user_metadata?.avatar_url as string) ?? null;

  const { data: votes, error } = await supabase
    .from(DB_TABLES.COINS)
    .select("created_id, season, coin_value, annict_id, created_at")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to fetch vote history:", error.code);
    throw new Error("Failed to fetch vote history");
  }

  const voteGroups = groupVotes(votes);
  const stats = summarizeVoteHistory(voteGroups);
  const recentGroups = voteGroups.slice(0, RECENT_VOTE_COUNT);
  const animeById = await getAnimeMapByIds(collectVoteAnnictIds(voteGroups));

  return (
    <VotePageShell
      breadcrumbItems={[{ label: "マイページ" }]}
      title={displayName}
      subtitle={
        annictUsername
          ? `@${annictUsername} · Annictアカウント連携済み`
          : "Annictアカウント連携済み"
      }
      avatar={
        avatarUrl ? (
          // biome-ignore lint/performance/noImgElement: 外部アバター画像を 画像最適化 を介さず直接表示するため
          <img
            src={avatarUrl}
            alt={displayName}
            className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-border"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted ring-1 ring-border">
            <UserCircle className="h-6 w-6 text-muted-foreground" />
          </div>
        )
      }
      actions={
        <>
          <Button asChild variant="outline" size="sm">
            <Link href="/my-votes">投票履歴 ({voteGroups.length}件)</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/">投票する</Link>
          </Button>
        </>
      }
    >
      <VoteSummaryStrip stats={stats} />

      {voteGroups.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <section aria-labelledby="season-summary-heading">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="season-summary-heading" className="text-sm font-bold">
                シーズン別
              </h2>
              <span className="text-xs tabular-nums text-muted-foreground">
                {stats.seasonSummaries.length}期
              </span>
            </div>

            <ul className="divide-y divide-border border-y border-border">
              {stats.seasonSummaries.map((season) => (
                <li
                  key={season.season}
                  className="flex items-center gap-3 py-2.5"
                >
                  <Link
                    href={`/seasons/${season.season}`}
                    className="w-24 shrink-0 text-sm font-semibold text-foreground transition-colors hover:text-coin"
                  >
                    {season.seasonLabel}
                  </Link>
                  <span className="min-w-0 flex-1 truncate text-xs tabular-nums text-muted-foreground">
                    {season.voteCount}回 · {season.uniqueWorkCount}作品
                  </span>
                  <div
                    className="hidden h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-muted sm:block"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full bg-coin/80"
                      style={{ width: `${season.sharePct}%` }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right text-sm font-bold tabular-nums text-coin">
                    {season.totalCoins.toLocaleString()}枚
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="top-works-heading">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="top-works-heading" className="text-sm font-bold">
                よく賭けた作品
              </h2>
              <span className="text-xs text-muted-foreground">
                合計コイン上位
              </span>
            </div>

            <ol className="divide-y divide-border border-y border-border">
              {stats.topWorks.map((work, index) => {
                const anime = animeById[work.annictId];
                return (
                  <li
                    key={work.annictId}
                    className="flex items-center gap-2.5 py-2"
                  >
                    <span className="w-4 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                      {index + 1}
                    </span>
                    <div className="h-7 w-12 shrink-0 overflow-hidden rounded-sm bg-muted">
                      {anime?.image ? (
                        <Thumbnail
                          src={anime.image}
                          fallbackSrc={anime.imageFallback}
                          alt={anime.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-xs font-medium text-foreground sm:text-sm"
                        title={anime?.title}
                      >
                        {anime?.title ?? `作品ID: ${work.annictId}`}
                      </p>
                      <p className="text-[11px] tabular-nums text-muted-foreground">
                        {anime?.media ? `${anime.media} · ` : ""}
                        {work.voteCount}回投票 · {work.latestSeasonLabel}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold tabular-nums text-coin">
                      {work.totalCoins.toLocaleString()}枚
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      )}

      <section className="mt-10" aria-labelledby="recent-votes-heading">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="recent-votes-heading" className="text-sm font-bold">
            最近の投票
          </h2>
          {voteGroups.length > 0 && (
            <Link
              href="/my-votes"
              className="inline-flex items-center gap-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              すべて見る（全{voteGroups.length}件）
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        {recentGroups.length === 0 ? (
          <div className="flex flex-col items-center gap-4 border-y border-border py-14 text-center">
            <Coins
              className="h-8 w-8 text-muted-foreground/40"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">
              まだ投票していません
            </p>
            <Button asChild size="sm" className="gap-1.5">
              <Link href="/">
                投票する
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        ) : (
          <VoteHistoryList groups={recentGroups} animeById={animeById} />
        )}
      </section>

      <section
        className="mt-12 border-t border-border pt-6"
        aria-labelledby="account-management-heading"
      >
        <h2
          id="account-management-heading"
          className="text-sm font-bold text-destructive"
        >
          アカウント管理
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          退会すると現在のアカウントで投票履歴を参照できなくなります。投票データは匿名の投票として保持され、再登録しても過去の履歴は引き継がれません。
        </p>
        <div className="mt-3">
          <DeleteAccountDialog />
        </div>
      </section>
    </VotePageShell>
  );
}
