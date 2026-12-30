"use client";

import { Coins } from "lucide-react";

export function VotedCoinCount({ votedCoins }: { votedCoins: number }) {
  return (
    <div className="flex w-20 shrink-0 items-center justify-end gap-1">
      <Coins className="size-4 shrink-0 text-coin" aria-hidden="true" />
      <span className="sr-only">投票コイン数 </span>
      <span className="text-base font-bold tabular-nums text-coin">
        {votedCoins}
      </span>
      <span className="text-xs text-muted-foreground">枚</span>
    </div>
  );
}
