import type { VoteOverviewStats } from "@/components/vote-history-model";
import { cn } from "@/lib/utils";

export function VoteSummaryStrip({ stats }: { stats: VoteOverviewStats }) {
  return (
    <dl className="grid grid-cols-3 divide-x divide-border border-y border-border">
      <SummaryCell
        label="参加シーズン"
        value={stats.seasonCount}
        unit="期"
        className="pr-3 sm:pr-4"
      />
      <SummaryCell
        label="投票作品"
        value={stats.uniqueWorkCount}
        unit="作品"
        className="px-3 sm:px-4"
      />
      <SummaryCell
        label="総コイン"
        value={stats.totalCoins}
        unit="枚"
        accent
        className="pl-3 sm:pl-4"
      />
    </dl>
  );
}

function SummaryCell({
  label,
  value,
  unit,
  accent,
  className,
}: {
  label: string;
  value: number;
  unit: string;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 py-3.5", className)}>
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
    </div>
  );
}
