import type { VoteOverviewStats } from "@/components/vote-history-model";
import { cn } from "@/lib/utils";

export function VoteSummaryStrip({ stats }: { stats: VoteOverviewStats }) {
  const hasVotes = stats.totalVotes > 0;

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
      <SummaryCell
        label="投票回数"
        value={stats.totalVotes}
        unit="回"
        sub={hasVotes ? `平均 ${stats.avgWorksPerVote} 作品/回` : "履歴なし"}
      />
      <SummaryCell
        label="参加シーズン"
        value={stats.seasonCount}
        unit="期"
        sub={stats.latestSeasonLabel ? `最新 ${stats.latestSeasonLabel}` : "—"}
      />
      <SummaryCell
        label="投票作品"
        value={stats.uniqueWorkCount}
        unit="作品"
        sub={hasVotes ? `延べ ${stats.totalEntryCount} 件` : "—"}
      />
      <SummaryCell
        label="総コイン"
        value={stats.totalCoins}
        unit="枚"
        sub={hasVotes ? `平均 ${stats.avgCoinsPerVote} 枚/回` : "—"}
        accent
      />
    </dl>
  );
}

function SummaryCell({
  label,
  value,
  unit,
  sub,
  accent,
}: {
  label: string;
  value: number;
  unit: string;
  sub: string;
  accent?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 flex items-baseline gap-1">
        <span
          className={cn(
            "text-xl font-semibold tracking-tight leading-snug tabular-nums",
            accent && "text-coin",
          )}
        >
          {value.toLocaleString()}
        </span>
        <span className="text-xs text-muted-foreground">{unit}</span>
      </dd>
      <dd className="mt-1 truncate text-xs tabular-nums text-muted-foreground">
        {sub}
      </dd>
    </div>
  );
}
