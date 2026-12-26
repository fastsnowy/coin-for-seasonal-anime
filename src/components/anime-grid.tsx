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
import { Input } from "./ui/input";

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
      <div className="relative mb-3">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="作品名で検索"
          aria-label="作品名で検索"
          autoComplete="off"
          className="pl-9"
        />
      </div>

      <div className="flex items-center justify-between mb-4 gap-3">
        <p role="status" className="text-xs text-muted-foreground tabular-nums">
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-28">
        {visibleAnimeList.length > 0 ? (
          visibleAnimeList.map((anime) => (
            <AnimeCard work={anime} key={anime.id} coins={coins} />
          ))
        ) : (
          <div className="col-span-full text-center py-16">
            <p className="text-muted-foreground">
              条件に一致するアニメがありません
            </p>
          </div>
        )}
      </div>

      {animeList.length > 0 && <AnimeSelector season={season} animeList={animeList} />}
    </>
  );
}
