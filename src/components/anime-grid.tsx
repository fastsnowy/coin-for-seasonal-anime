"use client";

import {
  filterAndSortAnime,
  getDefaultSortOrder,
  type MediaType,
  type SortOrder,
  type SortType,
} from "@/lib/anime-list";
import type { Anime } from "@/lib/annict-works";
import { Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { AnimeCard } from "./anime-card";
import { AnimeFilter } from "./anime-filter";
import { AnimeSelector } from "./anime-selector";

interface AnimeGridProps {
  season: string;
  animeList: Anime[];
  coins: {
    annict_id: number | null;
    total_coin_value: number | null;
    uu: number | null;
  }[];
}

export default function AnimeGrid({ season, animeList, coins }: AnimeGridProps) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [mediaType, setMediaType] = useState<MediaType>("all");
  const [sortBy, setSortBy] = useState<SortType>("coins");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const visibleAnimeList = useMemo(
    () => filterAndSortAnime(animeList, coins, { query: deferredQuery, mediaType, sortBy, sortOrder }),
    [animeList, coins, deferredQuery, mediaType, sortBy, sortOrder],
  );

  const handleSortChange = (value: SortType) => {
    setSortBy(value);
    setSortOrder(getDefaultSortOrder(value));
  };

  const activeFilterCount =
    (mediaType !== "all" ? 1 : 0) +
    (sortBy !== "coins" ? 1 : 0) +
    (sortOrder !== getDefaultSortOrder(sortBy) ? 1 : 0);

  return (
    <>
      <div className="mb-3 flex h-11 w-full items-center gap-2 rounded-md border border-input bg-background px-3 shadow-xs transition-[color,box-shadow] motion-reduce:transition-none focus-within:border-ring focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background dark:bg-input/30">
        <Search
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="作品名で検索"
          aria-label="作品名で検索"
          autoComplete="off"
          className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
        />
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <p role="status" aria-live="polite" className="text-xs text-muted-foreground tabular-nums">
          {visibleAnimeList.length} 作品
        </p>
        <AnimeFilter
          mediaType={mediaType}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onMediaTypeChange={setMediaType}
          onSortChange={handleSortChange}
          onSortOrderChange={setSortOrder}
          activeFilterCount={activeFilterCount}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleAnimeList.length > 0 ? (
          visibleAnimeList.map((anime) => (
            <AnimeCard work={anime} key={anime.id} coins={coins} />
          ))
        ) : (
          <div className="col-span-full py-12 text-center">
            <p className="text-sm text-muted-foreground">
              条件に一致するアニメがありません
            </p>
          </div>
        )}
      </div>

      {animeList.length > 0 && <AnimeSelector season={season} animeList={animeList} />}
    </>
  );
}
