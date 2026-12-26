import type { Anime } from "./annict-works";

export type MediaType = "all" | Anime["media"];
export type SortType = "coins" | "watchers" | "title";
export type SortOrder = "asc" | "desc";

type AnimeListOptions = {
  query: string;
  mediaType: MediaType;
  sortBy: SortType;
  sortOrder: SortOrder;
};

export function getDefaultSortOrder(sortBy: SortType): SortOrder {
  return sortBy === "title" ? "asc" : "desc";
}

/** 全角・半角、大文字・小文字、ひらがな・カタカナ、空白の違いを無視して比較できる形にする */
function normalizeTitle(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));
}

export function filterAndSortAnime(
  animeList: Anime[],
  coins: { annict_id: number | null; total_coin_value: number | null }[],
  { query, mediaType, sortBy, sortOrder }: AnimeListOptions,
): Anime[] {
  const normalizedQuery = normalizeTitle(query);
  const coinsById = new Map(coins.map((coin) => [coin.annict_id, coin.total_coin_value ?? 0]));

  const compareAscending = (a: Anime, b: Anime) => {
    switch (sortBy) {
      case "coins":
        return (coinsById.get(a.id) ?? 0) - (coinsById.get(b.id) ?? 0);
      case "watchers":
        return a.watchersCount - b.watchersCount;
      case "title":
        return a.title.localeCompare(b.title, "ja");
    }
  };

  return animeList
    .filter(
      (anime) =>
        (mediaType === "all" || anime.media === mediaType) &&
        normalizeTitle(anime.title).includes(normalizedQuery),
    )
    .sort((a, b) => (sortOrder === "asc" ? compareAscending(a, b) : compareAscending(b, a)));
}
