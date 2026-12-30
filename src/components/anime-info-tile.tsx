"use client";

import { Thumbnail } from "@/components/thumbnail";
import type { Anime } from "@/lib/annict-works";
import { Coins, Eye } from "lucide-react";

type AnimeInfoTileProps = {
  anime: Anime;
  totalCoins: number;
};

export function AnimeInfoTile({ anime, totalCoins }: AnimeInfoTileProps) {
  return (
    <div className="group relative flex min-h-24 min-w-0 flex-1 items-center overflow-hidden rounded-lg bg-muted">
      <Thumbnail
        src={anime.image}
        fallbackSrc={anime.imageFallback}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      <div className="absolute inset-0 bg-black/70" />

      <div className="relative flex h-full w-full flex-col justify-between gap-2 p-3 text-white">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1 tabular-nums">
            <Eye className="size-3.5" aria-hidden="true" />
            <span className="sr-only">視聴者数 </span>
            {anime.watchersCount.toLocaleString()}
          </span>
          {totalCoins > 0 && (
            <span className="flex items-center gap-1 font-semibold text-amber-300 tabular-nums">
              <Coins className="size-3.5" aria-hidden="true" />
              <span className="sr-only">総コイン数 </span>
              {totalCoins.toLocaleString()}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="shrink-0 rounded-sm bg-white/20 px-2 py-1 text-xs leading-none font-medium backdrop-blur-sm">
            {anime.media}
          </span>
          <span className="line-clamp-1 text-sm leading-snug font-semibold">
            {anime.title}
          </span>
        </div>
      </div>
    </div>
  );
}
