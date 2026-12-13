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

export type SeasonSummary = {
  season: string;
  seasonLabel: string;
  voteCount: number;
  uniqueWorkCount: number;
  totalCoins: number;
  sharePct: number;
};

export type WorkSummary = {
  annictId: number;
  totalCoins: number;
  voteCount: number;
  latestSeason: string;
  latestSeasonLabel: string;
};

export type VoteOverviewStats = {
  totalVotes: number;
  seasonCount: number;
  uniqueWorkCount: number;
  totalEntryCount: number;
  totalCoins: number;
  avgCoinsPerVote: number;
  avgWorksPerVote: number;
  latestSeasonLabel: string | null;
  seasonSummaries: SeasonSummary[];
  topWorks: WorkSummary[];
};

const SEASON_ORDER: Record<Season, number> = {
  winter: 1,
  spring: 2,
  summer: 3,
  autumn: 4,
};

function getSeasonSortKey(season: string): number {
  const match = season.match(/^(\d{4})-(spring|summer|autumn|winter)$/);
  if (!match) return 0;
  return Number.parseInt(match[1], 10) * 10 + SEASON_ORDER[match[2] as Season];
}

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

export function summarizeVoteHistory(
  groups: VoteGroup[],
  topWorkLimit = 5,
): VoteOverviewStats {
  let totalCoins = 0;
  let totalEntryCount = 0;
  const uniqueWorks = new Set<number>();

  const seasonAcc = new Map<
    string,
    {
      season: string;
      seasonLabel: string;
      voteCount: number;
      works: Set<number>;
      totalCoins: number;
    }
  >();

  const workAcc = new Map<number, WorkSummary>();

  for (const group of groups) {
    totalCoins += group.totalCoins;
    totalEntryCount += group.items.length;

    let seasonEntry = seasonAcc.get(group.season);
    if (!seasonEntry) {
      seasonEntry = {
        season: group.season,
        seasonLabel: group.seasonLabel,
        voteCount: 0,
        works: new Set<number>(),
        totalCoins: 0,
      };
      seasonAcc.set(group.season, seasonEntry);
    }
    seasonEntry.voteCount += 1;
    seasonEntry.totalCoins += group.totalCoins;

    for (const item of group.items) {
      uniqueWorks.add(item.annictId);
      seasonEntry.works.add(item.annictId);

      const existingWork = workAcc.get(item.annictId);
      if (!existingWork) {
        workAcc.set(item.annictId, {
          annictId: item.annictId,
          totalCoins: item.coinValue,
          voteCount: 1,
          latestSeason: group.season,
          latestSeasonLabel: group.seasonLabel,
        });
      } else {
        existingWork.totalCoins += item.coinValue;
        existingWork.voteCount += 1;
      }
    }
  }

  const seasonSummaries: SeasonSummary[] = Array.from(seasonAcc.values())
    .sort((a, b) => getSeasonSortKey(b.season) - getSeasonSortKey(a.season))
    .map((entry) => ({
      season: entry.season,
      seasonLabel: entry.seasonLabel,
      voteCount: entry.voteCount,
      uniqueWorkCount: entry.works.size,
      totalCoins: entry.totalCoins,
      sharePct:
        totalCoins > 0 ? Math.round((entry.totalCoins / totalCoins) * 100) : 0,
    }));

  const topWorks = Array.from(workAcc.values())
    .sort((a, b) => b.totalCoins - a.totalCoins || b.voteCount - a.voteCount)
    .slice(0, topWorkLimit);

  const totalVotes = groups.length;
  const avgCoinsPerVote = totalVotes > 0 ? Math.round(totalCoins / totalVotes) : 0;
  const avgWorksPerVote =
    totalVotes > 0 ? Math.round((totalEntryCount / totalVotes) * 10) / 10 : 0;

  return {
    totalVotes,
    seasonCount: seasonSummaries.length,
    uniqueWorkCount: uniqueWorks.size,
    totalEntryCount,
    totalCoins,
    avgCoinsPerVote,
    avgWorksPerVote,
    latestSeasonLabel: groups[0]?.seasonLabel ?? null,
    seasonSummaries,
    topWorks,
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
