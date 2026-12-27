interface AuditSkeletonProps {
  streamingUrl?: string;
}

export function AuditSkeleton({ streamingUrl }: AuditSkeletonProps) {
  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        {streamingUrl ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-cyan-400" />
              <span className="font-mono text-xs text-cyan-400">
                Streaming live Lighthouse + HTML Meta audit for {streamingUrl}
                ...
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              Running Mobile &amp; Desktop PageSpeed Insights and extracting
              Open Graph metadata in parallel.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="h-5 w-48 animate-pulse rounded bg-zinc-800" />
            <div className="h-4 w-72 animate-pulse rounded bg-zinc-800/70" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex h-44 animate-pulse flex-col items-center justify-center rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5"
          >
            <div className="h-20 w-20 rounded-full bg-zinc-800" />
            <div className="mt-4 h-4 w-24 rounded bg-zinc-800" />
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-40 animate-pulse rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-4"
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-2xl border border-zinc-800/90 bg-zinc-900/50" />
        <div className="h-80 animate-pulse rounded-2xl border border-zinc-800/90 bg-zinc-900/50" />
      </div>
    </div>
  );
}
