export type SeasonVote = {
  voteId: string;
  items: { annict_id: number; coin_value: number }[];
};

type VoteRow = { created_id: string; annict_id: number; coin_value: number };

/**
 * 同じシーズンの投票行を、編集できる1つの投票にまとめる。
 * 複数の投票があるときは最新の投票を編集対象とし、コイン数は作品ごとに最新の値を使う。
 */
export function toSeasonVote(rowsNewestFirst: VoteRow[]): SeasonVote | null {
  const [latest] = rowsNewestFirst;
  if (!latest) return null;
  const coinsById = new Map<number, number>();
  for (const { annict_id, coin_value } of rowsNewestFirst) {
    if (!coinsById.has(annict_id)) coinsById.set(annict_id, coin_value);
  }
  return {
    voteId: latest.created_id,
    items: Array.from(coinsById, ([annict_id, coin_value]) => ({ annict_id, coin_value })),
  };
}
