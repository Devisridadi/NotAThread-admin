'use client';

interface FilterTabsProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
}

/** A row of toggle buttons for a quick filter. */
export function FilterTabs<T extends string>({ label, value, options, onChange }: FilterTabsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${
              active ? 'border-brand bg-brand text-brand-contrast' : 'border-border bg-surface text-text hover:border-brand/50'
            }`}
          >
            {option.label}
            {option.count !== undefined && <span className="ml-1.5 tabular-nums opacity-80">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
