import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** The strip of key facts at the top of a screen. */
export function SummaryCards({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:auto-cols-fr xl:grid-flow-col xl:grid-cols-none">{children}</div>;
}

interface SummaryCardProps {
  icon: LucideIcon;
  label: string;
  /** The main fact. Plain text and numbers are shown large. */
  value: ReactNode;
  note?: ReactNode;
}

export function SummaryCard({ icon: Icon, label, value, note }: SummaryCardProps) {
  const plain = typeof value === 'string' || typeof value === 'number';
  return (
    <div className="flex gap-3 rounded-2xl border border-border bg-surface p-4">
      <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-brand">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-text-muted">{label}</p>
        <div className={plain ? 'break-words text-2xl font-semibold tabular-nums' : 'mt-0.5'}>{value}</div>
        {note && <div className="mt-0.5 text-sm text-text-muted">{note}</div>}
      </div>
    </div>
  );
}
