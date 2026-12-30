import { SeasonLoadingIndicator } from "@/components/season-loading-indicator";
import { Skeleton } from "@/components/ui/skeleton";

const CARD_SKELETON_IDS = [
  "season-card-1",
  "season-card-2",
  "season-card-3",
  "season-card-4",
  "season-card-5",
  "season-card-6",
];

function AnimeCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      <Skeleton className="aspect-video rounded-none" />
      <div className="space-y-3 p-4">
        <div className="min-h-[2.75rem] space-y-2">
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-12 rounded-sm" />
          <Skeleton className="ml-auto h-4 w-12" />
        </div>
      </div>
      <div className="px-4 pb-4">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="h-5 w-12" />
          <Skeleton className="size-11 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export default function SeasonLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-24 sm:px-6 lg:px-8">
      <SeasonLoadingIndicator />
      <div aria-hidden="true">
        <Skeleton className="mb-4 h-4 w-40" />

        <div className="mb-6 space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-48" />
        </div>

        <Skeleton className="mb-3 h-11 w-full rounded-md" />

        <div className="mb-4 flex items-center justify-between gap-3">
          <Skeleton className="h-4 w-16" />
          <div className="flex items-center gap-2">
            <Skeleton className="hidden h-9 w-32 md:block" />
            <Skeleton className="hidden h-9 w-32 md:block" />
            <Skeleton className="hidden size-9 md:block" />
            <Skeleton className="h-9 w-24 md:hidden" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CARD_SKELETON_IDS.map((id) => (
            <AnimeCardSkeleton key={id} />
          ))}
        </div>
      </div>
      <div className="pb-safe" aria-hidden="true" />
    </div>
  );
}
