import { getSeasonName, type Season } from "@/lib/seasons";

export type RawVoteRow = {
  created_id: string;
  season: string;
  coin_value: number;
  annict_id: number | null;
  created_at: string;
};

export type VoteItem = {
  annictId: number;
  coinValue: number;
};

export type VoteGroup = {
  createdId: string;
  season: string;
  seasonLabel: string;
  createdAt: string;
  totalCoins: number;
  items: VoteItem[];
};

export type VoteOverviewStats = {
  seasonCount: number;
  uniqueWorkCount: number;
  totalCoins: number;
};

export function formatSeasonLabel(season: string): string {
  const match = season.match(/^(\d{4})-(spring|summer|autumn|winter)$/);
  if (!match) return season;
  return `${match[1]}年${getSeasonName(match[2] as Season)}`;
}

export function formatVotedAt(createdAt: string): string {
  return new Date(createdAt).toLocaleString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tokyo",
  });
}

export function groupVotes(votes: RawVoteRow[]): VoteGroup[] {
  const grouped = new Map<string, VoteGroup>();

  for (const vote of votes) {
    let group = grouped.get(vote.created_id);
    if (!group) {
      group = {
        createdId: vote.created_id,
        season: vote.season,
        seasonLabel: formatSeasonLabel(vote.season),
        createdAt: vote.created_at,
        totalCoins: 0,
        items: [],
      };
      grouped.set(vote.created_id, group);
    }
    group.totalCoins += vote.coin_value;
    if (vote.annict_id !== null) {
      group.items.push({
        annictId: vote.annict_id,
        coinValue: vote.coin_value,
      });
    }
  }

  for (const group of grouped.values()) {
    group.items.sort((a, b) => b.coinValue - a.coinValue);
  }

  return Array.from(grouped.values());
}

export function collectVoteAnnictIds(groups: VoteGroup[]): number[] {
  return Array.from(
    new Set(groups.flatMap((group) => group.items.map((item) => item.annictId))),
  );
}

export function summarizeVoteHistory(groups: VoteGroup[]): VoteOverviewStats {
  return {
    seasonCount: new Set(groups.map((group) => group.season)).size,
    uniqueWorkCount: collectVoteAnnictIds(groups).length,
    totalCoins: groups.reduce((sum, group) => sum + group.totalCoins, 0),
  };
}

export function getUserDisplayName(user: {
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}): string {
  const meta = user.user_metadata;
  const candidates = [
    meta?.name,
    meta?.username,
    meta?.user_name,
    meta?.full_name,
    user.email,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate;
    }
  }
  return "ユーザー";
}

export function getAnnictUsername(user: {
  user_metadata?: Record<string, unknown>;
}): string | undefined {
  const username = user.user_metadata?.username ?? user.user_metadata?.user_name;
  return typeof username === "string" && username.trim().length > 0
    ? username
    : undefined;
}
