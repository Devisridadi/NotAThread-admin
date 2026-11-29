import type { IsoDateTime } from '@nat/contracts/entities';
import { formatDateTime } from '@/shared/lib/format';

export interface TimelineEntry {
  id: string;
  at: IsoDateTime;
  title: string;
  detail?: string | null;
  by?: string;
}

/** A newest-first list of events, such as an order's status history. */
export function Timeline({ entries, empty = 'Nothing recorded yet.' }: { entries: TimelineEntry[]; empty?: string }) {
  if (entries.length === 0) return <p className="text-sm text-text-muted">{empty}</p>;
  const sorted = [...entries].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <ol className="space-y-4">
      {sorted.map((entry) => (
        <li key={entry.id} className="relative border-l-2 border-border pl-4">
          <span aria-hidden className="absolute -left-[5px] top-1.5 size-2 rounded-full bg-brand" />
          <p className="text-sm font-semibold">{entry.title}</p>
          {entry.detail && <p className="mt-0.5 whitespace-pre-line text-sm text-text-muted">{entry.detail}</p>}
          <p className="mt-0.5 text-xs text-text-muted">
            <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
            {entry.by && ` · ${entry.by}`}
          </p>
        </li>
      ))}
    </ol>
  );
}
