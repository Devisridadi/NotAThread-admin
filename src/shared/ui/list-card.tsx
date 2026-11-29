'use client';

import { SlidersHorizontal, X } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { buttonClass } from './button-styles';
import { SelectField, type Choice } from './form-field';
import { SearchBox } from './search-box';

interface ListCardProps<S extends string> {
  /** Names the list for screen readers. */
  label: string;
  search: { label: string; value: string; onChange: (value: string) => void; placeholder?: string };
  sort?: { value: S; onChange: (value: S) => void; options: readonly Choice<S>[] };
  /** Extra filter fields, folded behind "More filters". */
  filters?: ReactNode;
  filterCount?: number;
  /** A line such as "Showing 4 products". Read out when it changes. */
  summary: ReactNode;
  /** Pass it only while something can be cleared. */
  onClear?: () => void;
  /** Buttons beside the search, such as "New offer". */
  actions?: ReactNode;
  children: ReactNode;
}

/** A card holding search, sort and filters above a list. */
export function ListCard<S extends string>({
  label,
  search,
  sort,
  filters,
  filterCount = 0,
  summary,
  onClear,
  actions,
  children,
}: ListCardProps<S>) {
  const [open, setOpen] = useState(false);
  const filtersId = useId();

  return (
    <section aria-label={label} className="min-w-0 rounded-2xl border border-border bg-surface">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <SearchBox {...search} className="flex-1" />
          {sort && (
            <SelectField
              label="Sort by"
              value={sort.value}
              onChange={(event) => sort.onChange(event.target.value as S)}
              options={sort.options}
              className="lg:w-56"
            />
          )}
          {filters && (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={filtersId}
              onClick={() => setOpen((value) => !value)}
              className={buttonClass('secondary')}
            >
              <SlidersHorizontal aria-hidden className="size-4" />
              More filters{filterCount > 0 && ` (${filterCount})`}
            </button>
          )}
          {actions}
        </div>
        {filters && open && (
          <div id={filtersId} className="grid gap-3 rounded-xl bg-surface-muted/40 p-3 sm:grid-cols-2 xl:grid-cols-4">
            {filters}
          </div>
        )}
        <div className="flex min-h-6 flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-text-muted" aria-live="polite">
            {summary}
          </p>
          {onClear && (
            <button type="button" onClick={onClear} className={buttonClass('quiet')}>
              <X aria-hidden className="size-4" />
              Clear filters
            </button>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}
