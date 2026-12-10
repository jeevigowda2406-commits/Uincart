export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-surface-muted ${className}`}
      aria-hidden="true"
    />
  );
}
