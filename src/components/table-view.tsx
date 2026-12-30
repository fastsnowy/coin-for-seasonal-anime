"use client";

import { AnimeInfoTile } from "./anime-info-tile";
import { VotedCoinCount } from "./voted-coin-count";
import type { Anime } from "@/lib/annict-works";

type TableViewProps = {
  animeList: Anime[];
  coins: {
    annict_id: number | null;
    total_coin_value: number | null;
    uu: number | null;
  }[];
  votedCoins: {
    annict_id: number | null;
    coin_value: number | null;
  }[];
};

export function TableView({ animeList, coins, votedCoins }: TableViewProps) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="text-xs font-medium text-muted-foreground">
          <th scope="col" className="py-2 pr-4 text-left font-medium">
            作品名
          </th>
          <th scope="col" className="w-20 py-2 text-right font-medium">
            コイン
          </th>
        </tr>
      </thead>
      <tbody>
        {animeList.map((anime) => {
          const totalCoins =
            coins.find((c) => c.annict_id === anime.id)?.total_coin_value || 0;
          const votedCoinValue =
            votedCoins?.find((c) => c.annict_id === anime.id)?.coin_value || 0;

          return (
            <tr key={anime.id}>
              <td className="py-1 pr-4">
                <AnimeInfoTile anime={anime} totalCoins={totalCoins} />
              </td>
              <td className="w-20 py-1 align-middle">
                <VotedCoinCount votedCoins={votedCoinValue} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
