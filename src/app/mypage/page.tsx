import { DeleteAccountDialog } from "@/components/delete-account-dialog";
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
  const recentGroups = voteGroups.slice(0, RECENT_VOTE_COUNT);
  const animeById = await getAnimeMapByIds(collectVoteAnnictIds(recentGroups));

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
      <VoteSummaryStrip stats={summarizeVoteHistory(voteGroups)} />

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
