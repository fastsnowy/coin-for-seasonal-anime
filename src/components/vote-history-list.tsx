"use client";

import { Thumbnail } from "@/components/thumbnail";
import { Button } from "@/components/ui/button";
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
    <ul className="divide-y divide-border">
      {groups.map((group) => {
        const isExpanded = expandedIds.has(group.createdId);
        const hasMore = group.items.length > DEFAULT_VISIBLE_WORKS;
        const visibleItems =
          isExpanded || !hasMore
            ? group.items
            : group.items.slice(0, DEFAULT_VISIBLE_WORKS);
        const hiddenCount = group.items.length - visibleItems.length;

        return (
          <li key={group.createdId} className="py-4 sm:py-6">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <Link
                  href={`/seasons/${group.season}`}
                  prefetch={false}
                  className="inline-flex min-h-11 items-center rounded-md text-sm font-semibold tabular-nums text-foreground transition-colors hover:text-primary"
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

              <div className="flex shrink-0 items-center gap-2">
                <span className="inline-flex items-baseline gap-1 pr-1 text-coin">
                  <Coins
                    className="size-4 self-center"
                    aria-hidden="true"
                  />
                  <span className="text-base font-bold tabular-nums">
                    {group.totalCoins.toLocaleString()}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">
                    枚
                  </span>
                </span>

                <Button asChild variant="ghost" size="sm" className="text-xs">
                  <Link href={`/results/${group.createdId}`} prefetch={false}>
                    結果を見る
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>

                {showDeleteAction && (
                  <VoteCardActions
                    createdId={group.createdId}
                    season={group.season}
                    seasonLabel={group.seasonLabel}
                  />
                )}
              </div>
            </div>

            {visibleItems.length > 0 && (
              <div
                id={`vote-items-${group.createdId}`}
                className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2"
              >
                {visibleItems.map((item) => {
                  const anime = animeById[item.annictId];
                  const sharePct =
                    group.totalCoins > 0
                      ? Math.round((item.coinValue / group.totalCoins) * 100)
                      : 0;

                  return (
                    <div
                      key={item.annictId}
                      className="flex min-w-0 items-center gap-3 py-1"
                    >
                      <div className="h-8 w-14 shrink-0 overflow-hidden rounded-sm bg-muted">
                        {anime?.image ? (
                          <Thumbnail
                            src={anime.image}
                            fallbackSrc={anime.imageFallback}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate text-sm font-medium text-foreground"
                          title={anime?.title}
                        >
                          {anime?.title ?? `作品ID: ${item.annictId}`}
                        </p>
                        <p className="text-xs tabular-nums text-muted-foreground">
                          {anime?.media ? `${anime.media} · ` : ""}
                          配分 {sharePct}%
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <div
                          className="hidden h-2 w-12 overflow-hidden rounded-full bg-muted lg:block"
                          aria-hidden="true"
                        >
                          <div
                            className="h-full bg-coin"
                            style={{ width: `${sharePct}%` }}
                          />
                        </div>
                        <span className="w-12 text-right text-sm font-semibold tabular-nums text-coin">
                          {item.coinValue}枚
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {hasMore && (
              <div className="mt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleExpand(group.createdId)}
                  aria-expanded={isExpanded}
                  aria-controls={`vote-items-${group.createdId}`}
                  className="text-xs tabular-nums text-muted-foreground hover:text-foreground"
                >
                  {isExpanded ? (
                    <>
                      折りたたむ
                      <ChevronUp className="size-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      他 {hiddenCount} 作品を表示
                      <ChevronDown className="size-3.5" aria-hidden="true" />
                    </>
                  )}
                </Button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
