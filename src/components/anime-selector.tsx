"use client";

import {
  atomBetCoinValue,
  atomClearVote,
  atomHasUnsavedVote,
  atomLoadSavedVote,
  atomRestoreSavedVote,
  atomSavedVote,
} from "@/global/atom";
import type { Anime } from "@/lib/annict-works";
import type { SeasonVote } from "@/lib/season-vote";
import { hasSupabaseAuthCookieInHeader } from "@/lib/supabase/cookies";
import { getMyVoteAction } from "@/lib/vote-load-action";
import { useAtomValue, useSetAtom } from "jotai";
import { Coins, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import { VoteConfirm } from "./anime-vote-confirm";
import { Button } from "./ui/button";

export function AnimeSelector({ season, animeList }: { season: string; animeList: Anime[] }) {
  const currentStatus = useAtomValue(atomBetCoinValue);
  const savedVote = useAtomValue(atomSavedVote);
  const hasUnsavedVote = useAtomValue(atomHasUnsavedVote);
  const clearVote = useSetAtom(atomClearVote);
  const loadSavedVote = useSetAtom(atomLoadSavedVote);
  const restoreSavedVote = useSetAtom(atomRestoreSavedVote);
  const [isLoading, setIsLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [frozenTotal, setFrozenTotal] = useState(0);

  const applyVote = useEffectEvent((vote: SeasonVote) => {
    const titles = new Map(animeList.map((anime) => [anime.id, anime.title]));
    loadSavedVote({
      voteId: vote.voteId,
      items: vote.items.map((item) => ({
        ...item,
        title: titles.get(item.annict_id) ?? `作品ID: ${item.annict_id}`,
      })),
    });
  });

  // 入力内容はこのシーズンを表示している間だけ保持する
  useEffect(() => {
    let cancelled = false;
    if (hasSupabaseAuthCookieInHeader(document.cookie)) {
      setIsLoading(true);
      getMyVoteAction(season)
        .then((vote) => {
          if (!cancelled && vote) applyVote(vote);
        })
        .catch(() => {
          if (!cancelled) toast.error("前回の投票を読み込めませんでした。ページを再読み込みしてください");
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
    }
    return () => {
      cancelled = true;
      clearVote();
    };
  }, [season, clearVote]);

  const resetHandler = () => {
    restoreSavedVote();
    toast.success(savedVote ? "前回の投票内容に戻しました" : "選択中の内容を初期化しました");
  };

  const selectCount = currentStatus.length;
  const liveTotal = currentStatus.reduce(
    (acc, item) => acc + (item.coin_value || 0),
    0,
  );
  const totalCoinValue = isSubmitting ? frozenTotal : liveTotal;

  if (selectCount === 0 && !savedVote && !confirmOpen) return null;

  return (
    <div className="fixed right-0 bottom-0 left-0 z-50 animate-slide-up-bar">
      <div className="border-t border-border/50 bg-card/80 pb-safe backdrop-blur-2xl">
        <div className="container mx-auto max-w-5xl px-4 py-3">
          <div className="flex items-center gap-3">
            <Button
              size="icon"
              variant="ghost"
              onClick={resetHandler}
              disabled={isSubmitting || !hasUnsavedVote}
              aria-label={savedVote ? "前回の投票内容に戻す" : "投票内容をリセット"}
              className="h-9 w-9 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Button>

            <div className="flex items-center gap-2 rounded-full border border-coin/10 bg-coin-muted px-4 py-1.5">
              <Coins className="h-4 w-4 shrink-0 text-coin" aria-hidden="true" />
              <span
                key={totalCoinValue}
                className="animate-coin-bounce text-lg font-bold text-coin tabular-nums"
              >
                {totalCoinValue}
              </span>
            </div>

            {savedVote && selectCount === 0 && !isSubmitting && (
              <p className="min-w-0 text-xs text-muted-foreground">
                取り消しは
                <Link href="/my-votes" prefetch={false} className="underline underline-offset-4">
                  投票履歴
                </Link>
                から
              </p>
            )}

            <div className="ml-auto shrink-0">
              <VoteConfirm
                seasonName={season}
                isLoading={isLoading}
                onOpenChange={setConfirmOpen}
                onSubmittingChange={(submitting) => {
                  if (submitting) setFrozenTotal(liveTotal);
                  setIsSubmitting(submitting);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
