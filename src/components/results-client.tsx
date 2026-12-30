"use client";

import { LayoutGrid, List } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GridView } from "./grid-view";
import { TableView } from "./table-view";
import type { Anime } from "@/lib/annict-works";

type ResultsClientProps = {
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

export function ResultsClient({
  animeList,
  coins,
  votedCoins,
}: ResultsClientProps) {
  return (
    <Tabs defaultValue="grid" className="gap-4">
      <div className="flex justify-end">
        <TabsList aria-label="表示形式">
          <TabsTrigger value="grid">
            <LayoutGrid className="size-4" aria-hidden="true" />
            グリッド
          </TabsTrigger>
          <TabsTrigger value="table">
            <List className="size-4" aria-hidden="true" />
            一覧
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="grid">
        <GridView animeList={animeList} coins={coins} votedCoins={votedCoins} />
      </TabsContent>
      <TabsContent value="table">
        <TableView animeList={animeList} coins={coins} votedCoins={votedCoins} />
      </TabsContent>
    </Tabs>
  );
}
