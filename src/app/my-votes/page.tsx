import { Button } from "@/components/ui/button";
import { VoteHistoryList } from "@/components/vote-history-list";
import {
  collectVoteAnnictIds,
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
import { ArrowRight, Coins, History, Link2, LogIn } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: `投票履歴 | ${siteName}`,
};

export default async function MyVotesPage() {
  const user = await getOptionalServerUser();

  const isLinkedAccount = Boolean(user && !user.is_anonymous);

  if (!user) {
    return (
      <VotePageShell
        breadcrumbItems={[{ label: "投票履歴" }]}
        title="投票履歴"
        subtitle="ログインすると投票履歴を確認できます"
      >
        <div className="flex flex-col items-center justify-center gap-4 border-y border-border py-16 text-center">
          <LogIn
            className="h-9 w-9 text-muted-foreground/40"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-base font-bold">ログインが必要です</p>
            <p className="text-sm text-muted-foreground">
              投票履歴を確認するにはログインしてください。
            </p>
          </div>
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/login?next=/my-votes" prefetch={false}>
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              ログイン
            </Link>
          </Button>
        </div>
      </VotePageShell>
    );
  }

  const supabase = await createSupabaseServerClient();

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
  const animeById = await getAnimeMapByIds(collectVoteAnnictIds(voteGroups));

  const breadcrumbItems = isLinkedAccount
    ? [{ label: "マイページ", href: "/mypage" }, { label: "投票履歴" }]
    : [{ label: "投票履歴" }];

  const subtitle = user.is_anonymous
    ? "匿名ユーザーとしての投票履歴"
    : `${getUserDisplayName(user)} の投票履歴`;

  return (
    <VotePageShell
      breadcrumbItems={breadcrumbItems}
      title="投票履歴"
      subtitle={subtitle}
      actions={
        <>
          {isLinkedAccount ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/mypage">マイページ</Link>
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/link">
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                Annictアカウント連携
              </Link>
            </Button>
          )}
          <Button asChild size="sm">
            <Link href="/">投票する</Link>
          </Button>
        </>
      }
    >
      <VoteSummaryStrip stats={summarizeVoteHistory(voteGroups)} />

      {voteGroups.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center gap-4 border-y border-border py-16 text-center">
          <History
            className="h-9 w-9 text-muted-foreground/40"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-base font-bold">投票履歴がありません</p>
            <p className="text-sm text-muted-foreground">
              アニメにコインを投票するとここに履歴が表示されます。
            </p>
          </div>
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/">
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              投票する
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      ) : (
        <section className="mt-8" aria-label="投票履歴一覧">
          <VoteHistoryList
            groups={voteGroups}
            animeById={animeById}
            showDeleteAction
          />
        </section>
      )}

      {user.is_anonymous && (
        <section
          className="mt-10 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between"
          aria-label="アカウント連携の案内"
        >
          <p className="text-xs leading-relaxed text-muted-foreground">
            現在は匿名ユーザーとして利用しています。Annictアカウントを連携すると、別のデバイスからも同じ投票履歴を確認できます。
          </p>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="shrink-0 gap-1.5"
          >
            <Link href="/link">
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              Annictアカウントを連携
            </Link>
          </Button>
        </section>
      )}
    </VotePageShell>
  );
}
