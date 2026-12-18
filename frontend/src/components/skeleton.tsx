export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton ${className}`} />;
}

export function ContentSkeleton({
  variant = "list",
}: {
  variant?: "cards" | "list" | "form";
}) {
  return (
    <div
      role="status"
      aria-label="Cargando información"
      aria-busy="true"
      className={`content-skeleton skeleton-${variant}`}
    >
      <span className="sr-only">Cargando información…</span>
      {Array.from(
        { length: variant === "cards" ? 6 : variant === "form" ? 2 : 5 },
        (_, index) => (
          <div key={index} className="skeleton-block">
            {variant === "cards" && <Skeleton className="skeleton-image" />}
            <Skeleton className="skeleton-title" />
            <Skeleton className="skeleton-line" />
            <Skeleton className="skeleton-line skeleton-short" />
            {variant === "form" && (
              <>
                <Skeleton className="skeleton-input" />
                <Skeleton className="skeleton-input" />
              </>
            )}
            <Skeleton className="skeleton-button" />
          </div>
        ),
      )}
    </div>
  );
}
