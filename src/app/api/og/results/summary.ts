import { createHash } from "node:crypto";

/** image は作品画像のURL (自前プロキシのパスやプレースホルダを含む) */
export type ShareItem = { title: string; coins: number; image: string };

export type ShareSummary = {
  seasonLabel: string;
  totalCoins: number;
  items: ShareItem[];
};

/** 投票内容を共有画像用に、コインの多い順の作品リストへまとめる */
export function summarizeVotes(
  votes: { annict_id: number | null; coin_value: number | null }[],
  animeList: { id: number; title: string; image: string }[],
): Pick<ShareSummary, "totalCoins" | "items"> {
  const works = new Map(animeList.map((anime) => [anime.id, anime]));
  const items = votes
    .flatMap((vote) => {
      const work = vote.annict_id === null ? undefined : works.get(vote.annict_id);
      return work && vote.coin_value ? [{ title: work.title, coins: vote.coin_value, image: work.image }] : [];
    })
    .sort((a, b) => b.coins - a.coins || a.title.localeCompare(b.title, "ja"));
  const totalCoins = votes.reduce((acc, vote) => acc + (vote.coin_value ?? 0), 0);
  return { totalCoins, items };
}

/** 投票を更新したときに古い画像のキャッシュを使わないよう、投票内容から作った版を付ける */
export function resultImagePath(
  id: string,
  votes: { annict_id: number | null; coin_value: number | null }[],
): string {
  const contents = votes.map((vote) => `${vote.annict_id}:${vote.coin_value}`).sort().join();
  const version = createHash("sha256").update(contents).digest("base64url").slice(0, 12);
  return `/api/og/results?id=${encodeURIComponent(id)}&v=${version}`;
}
