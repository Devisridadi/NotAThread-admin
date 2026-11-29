'use client';

import type { LucideIcon } from 'lucide-react';

export interface StageOption<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
  hint?: string;
  count?: number;
  /** Draws attention to a card with something to deal with. */
  alert?: boolean;
}

interface StageCardsProps<T extends string> {
  label: string;
  value: T;
  options: readonly StageOption<T>[];
  onChange: (value: T) => void;
}

const COLUMNS: Record<number, string> = {
  3: 'sm:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'sm:grid-cols-3 xl:grid-cols-5',
  6: 'sm:grid-cols-3 xl:grid-cols-6',
  7: 'sm:grid-cols-4 2xl:grid-cols-7',
};

/** Large cards that show a count and filter (or switch) what is below them. */
export function StageCards<T extends string>({ label, value, options, onChange }: StageCardsProps<T>) {
  return (
    <div role="group" aria-label={label} className={`grid grid-cols-2 gap-3 ${COLUMNS[options.length] ?? ''}`}>
      {options.map(({ icon: Icon, ...option }) => {
        const active = option.value === value;
        const alert = !active && option.alert;
        // Cards that only switch sections stay short on phones, so the section is not pushed far down.
        const plain = option.count === undefined;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`flex min-h-11 flex-col items-start justify-center rounded-2xl border text-left transition-colors last:odd:col-span-2 sm:justify-start sm:last:odd:col-span-1 ${plain ? 'p-3 sm:p-4' : 'p-4'} ${
              active
                ? 'border-brand bg-brand text-brand-contrast'
                : alert
                  ? 'border-border border-l-4 border-l-danger bg-surface hover:border-brand/60'
                  : 'border-border bg-surface hover:border-brand/60'
            }`}
          >
            <Icon aria-hidden className={`size-5 ${plain ? 'hidden sm:block' : ''} ${active ? 'text-gold' : alert ? 'text-danger' : 'text-text-muted'}`} />
            {option.count !== undefined && <span className="mt-2 text-3xl font-semibold tabular-nums">{option.count}</span>}
            <span className={`font-semibold ${plain ? 'text-sm sm:mt-2 sm:text-base' : ''}`}>{option.label}</span>
            {option.hint && (
              <span className={`text-xs ${plain ? 'hidden sm:block' : ''} ${active ? 'text-brand-contrast/80' : 'text-text-muted'}`}>
                {option.hint}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
