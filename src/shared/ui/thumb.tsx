/** A tinted square with initials, used where a sample record has no picture. */
export function Thumb({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-surface-muted font-semibold text-brand ${
        size === 'sm' ? 'size-9 text-xs' : 'size-11 text-sm'
      }`}
    >
      {initials}
    </span>
  );
}
