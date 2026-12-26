"use client";

import { Thumbnail } from "@/components/thumbnail";
import { VoteCardActions } from "@/components/vote-card-actions";
import {
  type VoteGroup,
  formatVotedAt,
} from "@/components/vote-history-model";
import type { Anime } from "@/lib/annict-works";
import { ChevronDown, ChevronRight, ChevronUp, Coins } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const DEFAULT_VISIBLE_WORKS = 6;

export function VoteHistoryList({
  groups,
  animeById,
  showDeleteAction = false,
}: {
  groups: VoteGroup[];
  animeById: Record<number, Anime>;
  showDeleteAction?: boolean;
}) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const toggleExpand = (createdId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(createdId)) {
        next.delete(createdId);
      } else {
        next.add(createdId);
      }
      return next;
    });
  };

  if (groups.length === 0) return null;

  return (
    <ul className="divide-y divide-border border-y border-border">
      {groups.map((group) => {
        const isExpanded = expandedIds.has(group.createdId);
        const hasMore = group.items.length > DEFAULT_VISIBLE_WORKS;
        const visibleItems =
          isExpanded || !hasMore
            ? group.items
            : group.items.slice(0, DEFAULT_VISIBLE_WORKS);
        const hiddenCount = group.items.length - visibleItems.length;

        return (
          <li key={group.createdId} className="py-4 sm:py-5">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <Link
                  href={`/seasons/${group.season}`}
                  prefetch={false}
                  className="text-sm font-bold text-foreground transition-colors hover:text-coin"
                >
                  {group.seasonLabel}
                </Link>
                <time
                  dateTime={group.createdAt}
                  className="text-xs tabular-nums text-muted-foreground"
                >
                  {formatVotedAt(group.createdAt)}
                </time>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {group.items.length}作品
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <span className="inline-flex items-baseline gap-1 text-coin">
                  <Coins
                    className="h-3.5 w-3.5 self-center"
                    aria-hidden="true"
                  />
                  <span className="text-base font-bold tabular-nums">
                    {group.totalCoins.toLocaleString()}
                  </span>
                  <span className="text-[11px] font-normal text-muted-foreground">
                    枚
                  </span>
                </span>

                <Link
                  href={`/results/${group.createdId}`}
                  prefetch={false}
                  className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  結果を見る
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>

                {showDeleteAction && (
                  <VoteCardActions createdId={group.createdId} season={group.season} />
                )}
              </div>
            </div>

            {visibleItems.length > 0 && (
              <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-1.5 md:grid-cols-2">
                {visibleItems.map((item) => {
                  const anime = animeById[item.annictId];
                  const sharePct =
                    group.totalCoins > 0
                      ? Math.round((item.coinValue / group.totalCoins) * 100)
                      : 0;

                  return (
                    <div
                      key={item.annictId}
                      className="flex min-w-0 items-center gap-2.5 py-1"
                    >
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

                      <div className="flex min-w-0 flex-1 items-center gap-1.5">
                        {anime?.media && (
                          <span className="shrink-0 rounded border border-border px-1 py-0.5 text-[10px] font-medium leading-none text-muted-foreground">
                            {anime.media}
                          </span>
                        )}
                        <span
                          className="truncate text-xs font-medium text-foreground sm:text-sm"
                          title={anime?.title}
                        >
                          {anime?.title ?? `作品ID: ${item.annictId}`}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <div
                          className="hidden h-1 w-12 overflow-hidden rounded-full bg-muted sm:block"
                          aria-hidden="true"
                        >
                          <div
                            className="h-full bg-coin/80"
                            style={{ width: `${sharePct}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-[11px] tabular-nums text-muted-foreground">
                          {sharePct}%
                        </span>
                        <span className="w-12 text-right text-xs font-semibold tabular-nums text-coin sm:text-sm">
                          {item.coinValue}枚
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {hasMore && (
              <button
                type="button"
                onClick={() => toggleExpand(group.createdId)}
                aria-expanded={isExpanded}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {isExpanded ? (
                  <>
                    折りたたむ
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    他 {hiddenCount} 作品を表示
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
