"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VoteHistoryList } from "@/components/vote-history-list";
import type {
  SeasonSummary,
  VoteGroup,
} from "@/components/vote-history-model";
import type { Anime } from "@/lib/annict-works";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type SortMode = "newest" | "coins";

export function VoteHistoryBrowser({
  groups,
  seasonSummaries,
  animeById,
}: {
  groups: VoteGroup[];
  seasonSummaries: SeasonSummary[];
  animeById: Record<number, Anime>;
}) {
  const [selectedSeason, setSelectedSeason] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortMode>("newest");

  const effectiveSeason =
    selectedSeason === "all" ||
    seasonSummaries.some((s) => s.season === selectedSeason)
      ? selectedSeason
      : "all";

  const filteredGroups = useMemo(() => {
    const base =
      effectiveSeason === "all"
        ? groups
        : groups.filter((group) => group.season === effectiveSeason);

    if (sortBy === "coins") {
      return [...base].sort((a, b) => b.totalCoins - a.totalCoins);
    }
    return base;
  }, [groups, effectiveSeason, sortBy]);

  const filteredStats = useMemo(() => {
    let coins = 0;
    const works = new Set<number>();
    for (const group of filteredGroups) {
      coins += group.totalCoins;
      for (const item of group.items) {
        works.add(item.annictId);
      }
    }
    return {
      voteCount: filteredGroups.length,
      uniqueWorks: works.size,
      totalCoins: coins,
    };
  }, [filteredGroups]);

  const activeSeasonSummary = seasonSummaries.find(
    (s) => s.season === effectiveSeason,
  );

  return (
    <section className="mt-8" aria-label="投票履歴一覧">
      <Tabs
        value={effectiveSeason}
        onValueChange={setSelectedSeason}
        className="gap-0"
      >
        <div className="overflow-x-auto pb-2 hide-scrollbar">
          <TabsList aria-label="シーズン絞り込み">
            <TabsTrigger value="all" className="text-xs sm:text-sm">
              すべて
              <span className="text-xs tabular-nums text-muted-foreground">
                ({groups.length})
              </span>
            </TabsTrigger>
            {seasonSummaries.map((season) => (
              <TabsTrigger
                key={season.season}
                value={season.season}
                className="text-xs tabular-nums sm:text-sm"
              >
                {season.seasonLabel}
                <span className="text-xs tabular-nums text-muted-foreground">
                  ({season.voteCount})
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>

      <div className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
          <span role="status" aria-live="polite">
            {filteredStats.voteCount}件の投票 · {filteredStats.uniqueWorks}作品 ·
            計{filteredStats.totalCoins.toLocaleString()}枚
          </span>
          {activeSeasonSummary && (
            <Link
              href={`/seasons/${activeSeasonSummary.season}`}
              className="inline-flex min-h-11 items-center gap-1 rounded-md px-1 font-medium text-primary underline-offset-4 hover:underline"
            >
              {activeSeasonSummary.seasonLabel}のアニメ一覧
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        <Tabs
          value={sortBy}
          onValueChange={(v) => setSortBy(v as SortMode)}
          className="gap-0"
        >
          <TabsList aria-label="並び順">
            <TabsTrigger value="newest" className="text-xs">
              新しい順
            </TabsTrigger>
            <TabsTrigger value="coins" className="text-xs">
              コインが多い順
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <VoteHistoryList
        groups={filteredGroups}
        animeById={animeById}
        showDeleteAction
      />
    </section>
  );
}
