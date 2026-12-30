export function SeasonLoadingIndicator() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-background/85 backdrop-blur-md"
    >
      <span
        className="size-8 animate-spin rounded-full border-2 border-coin/20 border-t-coin motion-reduce:animate-none"
        aria-hidden="true"
      />
      <p className="text-sm text-muted-foreground">読み込み中...</p>
    </div>
  );
}
