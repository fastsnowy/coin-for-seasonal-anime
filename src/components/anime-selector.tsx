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
      <div className="border-t border-border bg-card/90 pb-safe px-safe backdrop-blur-xl">
        <div className="mx-auto w-full max-w-5xl px-4 py-3 sm:px-6 lg:px-8">
          {savedVote && selectCount === 0 && !isSubmitting && (
            <p className="mb-1 text-xs text-muted-foreground">
              取り消しは
              <Link
                href="/my-votes"
                prefetch={false}
                className="inline-flex min-h-11 items-center px-1 font-medium text-primary underline underline-offset-4"
              >
                投票履歴
              </Link>
              から行えます
            </p>
          )}
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              size="icon"
              variant="ghost"
              onClick={resetHandler}
              disabled={isSubmitting || !hasUnsavedVote}
              aria-label={savedVote ? "前回の投票内容に戻す" : "投票内容をリセット"}
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
            </Button>

            <div
              role="status"
              aria-live="polite"
              aria-label={`合計 ${totalCoinValue} コイン`}
              className="flex min-h-11 items-center gap-2 rounded-full border border-coin/30 bg-coin-muted px-3 py-2 sm:px-4"
            >
              <Coins className="size-4 shrink-0 text-coin" aria-hidden="true" />
              <span
                key={totalCoinValue}
                className="animate-coin-bounce text-base font-bold text-coin tabular-nums"
              >
                {totalCoinValue}
              </span>
            </div>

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
