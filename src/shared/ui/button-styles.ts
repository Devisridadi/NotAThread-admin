const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

const VARIANTS = {
  primary: 'bg-brand text-brand-contrast hover:bg-brand-hover',
  secondary: 'border border-brand/40 bg-surface text-brand hover:bg-surface-muted',
  danger: 'border border-danger/50 bg-surface text-danger hover:bg-danger hover:text-brand-contrast',
  quiet: 'px-2 text-brand underline-offset-4 hover:underline',
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

/** Class names for a button or a link that looks like one. */
export function buttonClass(variant: ButtonVariant = 'primary', extra = ''): string {
  return `${BASE} ${VARIANTS[variant]} ${extra}`.trim();
}
