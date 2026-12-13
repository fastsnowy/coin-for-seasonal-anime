"use client";

import { VoteHistoryList } from "@/components/vote-history-list";
import type {
  SeasonSummary,
  VoteGroup,
} from "@/components/vote-history-model";
import type { Anime } from "@/lib/annict-works";
import { cn } from "@/lib/utils";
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
      <div className="flex items-center gap-4 overflow-x-auto border-b border-border hide-scrollbar">
        <FilterTab
          active={effectiveSeason === "all"}
          onClick={() => setSelectedSeason("all")}
          label="すべて"
          count={groups.length}
        />
        {seasonSummaries.map((season) => (
          <FilterTab
            key={season.season}
            active={effectiveSeason === season.season}
            onClick={() => setSelectedSeason(season.season)}
            label={season.seasonLabel}
            count={season.voteCount}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
          <span>
            {filteredStats.voteCount}件の投票 · {filteredStats.uniqueWorks}作品 ·
            計{filteredStats.totalCoins.toLocaleString()}枚
          </span>
          {activeSeasonSummary && (
            <Link
              href={`/seasons/${activeSeasonSummary.season}`}
              className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-coin"
            >
              {activeSeasonSummary.seasonLabel}のアニメ一覧
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          )}
        </div>

        <div
          className="flex items-center gap-3"
          role="group"
          aria-label="並び順"
        >
          {(
            [
              { id: "newest", label: "新しい順" },
              { id: "coins", label: "コインが多い順" },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setSortBy(option.id)}
              aria-pressed={sortBy === option.id}
              className={cn(
                "transition-colors",
                sortBy === option.id
                  ? "font-semibold text-foreground underline underline-offset-4"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <VoteHistoryList
        groups={filteredGroups}
        animeById={animeById}
        showDeleteAction
      />
    </section>
  );
}

function FilterTab({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "-mb-px shrink-0 border-b-2 py-2.5 text-xs transition-colors sm:text-sm",
        active
          ? "border-primary font-semibold text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
      <span className="ml-1.5 text-[11px] tabular-nums text-muted-foreground">
        ({count})
      </span>
    </button>
  );
}
