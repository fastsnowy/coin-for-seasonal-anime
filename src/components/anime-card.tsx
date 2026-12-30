"use client";
import { memo } from "react";

import { CoinStepper } from "@/components/coin-stepper";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Thumbnail } from "@/components/thumbnail";
import { Badge } from "@/components/ui/badge";
import type { Anime } from "@/lib/annict-works";
import { cn } from "@/lib/utils";
import { Icon } from "@iconify/react";
import { Coins, Eye } from "lucide-react";
import Link from "next/link";

type AnimeCardProps = {
  work: Anime;
  coins: {
    annict_id: number | null;
    total_coin_value: number | null;
    uu: number | null;
  }[];
  isVoted?: boolean;
  votedCoins?: {
    annict_id: number | null;
    coin_value: number | null;
  }[];
};

const MemoCoinStepper = memo(function MemoCoinStepper({
  work,
}: {
  work: Anime;
}) {
  return <CoinStepper workId={work.id} title={work.title} />;
});

export function AnimeCard({
  work,
  coins,
  isVoted,
  votedCoins,
}: AnimeCardProps) {
  const coinValue =
    coins.find((c) => c.annict_id === work.id)?.total_coin_value || 0;
  const votedCoinValue =
    votedCoins?.find((c) => c.annict_id === work.id)?.coin_value || 0;
  const hasVote = isVoted && votedCoinValue > 0;

  return (
    <div
      className={cn(
        "group flex flex-col overflow-hidden rounded-lg border border-border bg-card duration-200",
        "transition-[border-color,box-shadow] motion-reduce:transition-none",
        hasVote
          ? "border-coin/30"
          : "hover:border-input hover:shadow-sm",
      )}
    >
      <a
        href={work.officialSiteUrl ?? `https://annict.com/works/${work.id}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          work.officialSiteUrl
            ? `${work.title}の公式サイトを開く`
            : `${work.title}のAnnictページを開く`
        }
        className="relative block"
      >
        <AspectRatio ratio={16 / 9} className="overflow-hidden bg-muted">
          <Thumbnail
            src={work.image}
            fallbackSrc={work.imageFallback}
            alt=""
            width={320}
            height={180}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        </AspectRatio>
        {coinValue > 0 && (
          <div className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-black/75 px-2 py-1 text-xs backdrop-blur-sm">
            <Coins className="size-3 text-amber-300" aria-hidden="true" />
            <span className="sr-only">総コイン数 </span>
            <span className="font-semibold text-white tabular-nums">
              {coinValue.toLocaleString()}
            </span>
          </div>
        )}
      </a>

      <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
        <h3 className="line-clamp-2 min-h-[2.75rem] text-sm leading-snug font-semibold">
          {work.title}
        </h3>

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="rounded-sm">
            {work.media}
          </Badge>
          {work.twitterUrl && (
            <Link
              href={`https://twitter.com/${encodeURIComponent(work.twitterUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${work.title}のX`}
              className="touch-target inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Icon
                icon="fa6-brands:x-twitter"
                aria-hidden="true"
                className="size-3.5"
              />
            </Link>
          )}
          <Link
            href={`https://annict.com/works/${work.id}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${work.title}のAnnictページ`}
            className="touch-target inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Icon
              icon="uil:letter-english-a"
              aria-hidden="true"
              className="size-4"
            />
          </Link>
          <div className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
            <Eye className="size-3.5" aria-hidden="true" />
            <span className="sr-only">視聴者数 </span>
            <span className="tabular-nums">
              {work.watchersCount.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      <div className="px-4 pb-4">
        {isVoted ? (
          <div
            className={cn(
              "flex min-h-11 items-center justify-center gap-2 rounded-md px-3 py-2",
              hasVote ? "bg-coin-muted" : "bg-muted",
            )}
          >
            <Coins
              className={cn(
                "size-4",
                hasVote ? "text-coin" : "text-muted-foreground",
              )}
              aria-hidden="true"
            />
            <span
              className={cn(
                "text-base font-bold tabular-nums",
                hasVote ? "text-coin" : "text-muted-foreground",
              )}
            >
              {votedCoinValue}
            </span>
          </div>
        ) : (
          <MemoCoinStepper work={work} />
        )}
      </div>
    </div>
  );
}
