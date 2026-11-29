import type { ReactNode } from 'react';

export interface SummaryItem {
  label: string;
  value: ReactNode;
  strong?: boolean;
}

/** Label and value pairs, for details such as a total or a contact. */
export function SummaryList({ items }: { items: SummaryItem[] }) {
  return (
    <dl className="divide-y divide-border text-sm">
      {items.map((item) => (
        <div key={item.label} className={`flex justify-between gap-4 py-2 ${item.strong ? 'font-semibold' : ''}`}>
          <dt className={item.strong ? '' : 'text-text-muted'}>{item.label}</dt>
          <dd className="min-w-0 break-words text-right tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
