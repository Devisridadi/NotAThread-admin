import type { ReactNode } from 'react';

const TONES = {
  neutral: 'text-text-muted',
  info: 'text-info',
  warning: 'text-warning',
  success: 'text-success',
  danger: 'text-danger',
} as const;

export type BadgeTone = keyof typeof TONES;

/** A small outlined label. The text carries the meaning; the colour only supports it. */
export function StatusBadge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border border-current bg-surface px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
