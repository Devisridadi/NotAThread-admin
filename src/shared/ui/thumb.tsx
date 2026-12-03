const SIZES = { sm: 'size-9 text-xs', md: 'size-11 text-sm', lg: 'size-16 text-base' } as const;

export type ThumbSize = keyof typeof SIZES;

interface ThumbProps {
  name: string;
  size?: ThumbSize;
  picture?: { url: string; cutout: boolean };
}

/** A square picture of a record, or a tinted square with initials where there is none. */
export function Thumb({ name, size = 'md', picture }: ThumbProps) {
  const box = `inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-muted font-semibold text-brand ${SIZES[size]}`;
  if (picture) {
    return (
      <span aria-hidden className={box}>
        {/* Already resized by the shop server, so next/image is not used. Decorative: the name is beside it. */}
        <img src={picture.url} alt="" loading="lazy" className={`size-full ${picture.cutout ? 'object-contain p-0.5' : 'object-cover'}`} />
      </span>
    );
  }
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');
  return (
    <span aria-hidden className={box}>
      {initials}
    </span>
  );
}
