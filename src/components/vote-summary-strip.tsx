import type { VoteOverviewStats } from "@/components/vote-history-model";
import { cn } from "@/lib/utils";

export function VoteSummaryStrip({ stats }: { stats: VoteOverviewStats }) {
  const hasVotes = stats.totalVotes > 0;

  return (
    <dl className="grid grid-cols-2 border-y border-border sm:grid-cols-4">
      <SummaryCell
        label="投票回数"
        value={stats.totalVotes}
        unit="回"
        sub={hasVotes ? `平均 ${stats.avgWorksPerVote} 作品/回` : "履歴なし"}
        className="border-r border-b py-3.5 pr-3 sm:border-b-0 sm:pr-4 sm:pl-0"
      />
      <SummaryCell
        label="参加シーズン"
        value={stats.seasonCount}
        unit="期"
        sub={stats.latestSeasonLabel ? `最新 ${stats.latestSeasonLabel}` : "—"}
        className="border-b py-3.5 pl-3 sm:border-r sm:border-b-0 sm:px-4"
      />
      <SummaryCell
        label="投票作品"
        value={stats.uniqueWorkCount}
        unit="作品"
        sub={hasVotes ? `延べ ${stats.totalEntryCount} 件` : "—"}
        className="border-r py-3.5 pr-3 sm:px-4"
      />
      <SummaryCell
        label="総コイン"
        value={stats.totalCoins}
        unit="枚"
        sub={hasVotes ? `平均 ${stats.avgCoinsPerVote} 枚/回` : "—"}
        accent
        className="py-3.5 pl-3 sm:pr-0 sm:pl-4"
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
  className,
}: {
  label: string;
  value: number;
  unit: string;
  sub: string;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[11px] font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 flex items-baseline gap-1">
        <span
          className={cn(
            "text-2xl font-bold tracking-tight tabular-nums",
            accent && "text-coin",
          )}
        >
          {value.toLocaleString()}
        </span>
        <span className="text-xs text-muted-foreground">{unit}</span>
      </dd>
      <dd className="mt-0.5 truncate text-[11px] tabular-nums text-muted-foreground">
        {sub}
      </dd>
    </div>
  );
}
