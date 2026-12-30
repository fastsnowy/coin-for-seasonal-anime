import type { Anime } from "@/lib/annict-works";
import { cn } from "@/lib/utils";
import { Coins, Eye } from "lucide-react";

interface RankingSectionProps {
  animeList: Anime[];
  coins: {
    annict_id: number | null;
    total_coin_value: number | null;
    uu: number | null;
  }[];
}

export default function RankingSection({
  animeList,
  coins,
}: RankingSectionProps) {
  const ranked = [...animeList]
    .map((anime) => ({
      ...anime,
      totalCoins:
        coins.find((c) => c.annict_id === anime.id)?.total_coin_value || 0,
    }))
    .sort((a, b) => b.totalCoins - a.totalCoins)
    .slice(0, 3);

  if (ranked.length === 0 || ranked[0].totalCoins === 0) return null;

  return (
    <section className="mb-8" aria-labelledby="coin-ranking-heading">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2
          id="coin-ranking-heading"
          className="text-xl font-semibold tracking-tight leading-snug"
        >
          コインランキング
        </h2>
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          上位 {ranked.length} 作品
        </span>
      </div>
      <ol className="grid gap-x-6 sm:grid-cols-3">
        {ranked.map((anime, i) => (
          <li
            key={anime.id}
            className="flex min-w-0 items-start gap-4 py-3"
          >
            <span
              role="img"
              aria-label={`${i + 1}位`}
              className={cn(
                "shrink-0 text-3xl font-bold leading-none tracking-tight tabular-nums md:text-4xl",
                i === 0 ? "text-coin" : "text-muted-foreground",
              )}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <h3
                className="mb-2 line-clamp-2 text-sm font-semibold leading-snug"
                title={anime.title}
              >
                {anime.title}
              </h3>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1 font-semibold text-foreground tabular-nums">
                  <Coins className="size-3.5 text-coin" aria-hidden="true" />
                  <span className="sr-only">コイン数 </span>
                  {anime.totalCoins.toLocaleString()}
                </span>
                <span className="flex items-center gap-1 tabular-nums">
                  <Eye className="size-3.5" aria-hidden="true" />
                  <span className="sr-only">視聴者数 </span>
                  {anime.watchersCount.toLocaleString()}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
