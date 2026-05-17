interface SkeletonLoaderProps {
  variant?: "dashboard" | "chat" | "card";
  count?: number;
}

function SkeletonPulse({ className = "" }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-xl bg-muted/60 ${className}`} />
  );
}

export function SkeletonLoader({ variant = "dashboard", count = 6 }: SkeletonLoaderProps) {
  if (variant === "chat") {
    return (
      <div className="space-y-4 p-4">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className={`flex gap-3 ${i % 2 === 0 ? "" : "justify-end"}`}>
            {i % 2 === 0 && <SkeletonPulse className="h-8 w-8 rounded-full shrink-0" />}
            <div className="space-y-2" style={{ maxWidth: "70%" }}>
              <SkeletonPulse className={`h-4 ${i % 2 === 0 ? "w-48" : "w-36"}`} />
              <SkeletonPulse className={`h-4 ${i % 2 === 0 ? "w-64" : "w-28"}`} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div className="space-y-3">
        <SkeletonPulse className="h-5 w-3/4" />
        <SkeletonPulse className="h-4 w-1/2" />
        <SkeletonPulse className="h-20 w-full" />
      </div>
    );
  }

  // dashboard variant
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-border/50 bg-card p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <SkeletonPulse className="h-5 w-32" />
            <SkeletonPulse className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonPulse className="h-4 w-24" />
          <div className="flex gap-4 pt-2">
            <SkeletonPulse className="h-4 w-16" />
            <SkeletonPulse className="h-4 w-16" />
          </div>
          <div className="flex gap-2 pt-2">
            <SkeletonPulse className="h-8 flex-1" />
            <SkeletonPulse className="h-8 w-8" />
          </div>
        </div>
      ))}
    </div>
  );
}
