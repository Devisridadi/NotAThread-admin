'use client';

import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { useId, useState } from 'react';
import { buttonClass } from '@/shared/ui/button-styles';
import { INPUT_CLASS, type Choice } from '@/shared/ui/form-field';

const ICON_BUTTON =
  'inline-flex size-11 items-center justify-center rounded-full text-brand hover:bg-surface-muted disabled:opacity-30';

interface OrderedPickerProps {
  label: string;
  hint?: string;
  choices: Choice[];
  value: string[];
  onChange: (value: string[]) => void;
  max?: number;
}

/** Pick several items and put them in the order the site shows them. */
export function OrderedPicker({ label, hint, choices, value, onChange, max }: OrderedPickerProps) {
  const id = useId();
  const [adding, setAdding] = useState('');
  const name = (key: string) => choices.find((item) => item.value === key)?.label ?? `${key} (no longer available)`;
  const remaining = choices.filter((item) => !value.includes(item.value));
  const full = max !== undefined && value.length >= max;

  const move = (index: number, offset: -1 | 1) => {
    const next = [...value];
    const [item] = next.splice(index, 1);
    if (item !== undefined) next.splice(index + offset, 0, item);
    onChange(next);
  };

  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-semibold">{label}</legend>
      {hint && <p className="text-xs text-text-muted">{hint}</p>}
      {value.length === 0 ? (
        <p className="mt-2 text-sm text-text-muted">Nothing chosen. The section is hidden.</p>
      ) : (
        <ol className="mt-2 divide-y divide-border rounded-xl border border-border">
          {value.map((key, index) => (
            <li key={key} className="flex items-center gap-1 py-0.5 pl-3 pr-1 text-sm">
              <span className="w-6 text-text-muted tabular-nums">{index + 1}.</span>
              <span className="min-w-0 flex-1 truncate">{name(key)}</span>
              <button type="button" className={ICON_BUTTON} disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${name(key)} up`}>
                <ArrowUp aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                className={ICON_BUTTON}
                disabled={index === value.length - 1}
                onClick={() => move(index, 1)}
                aria-label={`Move ${name(key)} down`}
              >
                <ArrowDown aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                className={ICON_BUTTON}
                onClick={() => onChange(value.filter((item) => item !== key))}
                aria-label={`Remove ${name(key)}`}
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ol>
      )}
      {remaining.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label htmlFor={id} className="sr-only">
            Add to {label}
          </label>
          <select id={id} value={adding} onChange={(event) => setAdding(event.target.value)} className={`${INPUT_CLASS} w-auto min-w-0 flex-1`} disabled={full}>
            <option value="">{full ? `Up to ${max} only` : 'Choose one to add'}</option>
            {remaining.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={buttonClass('secondary')}
            disabled={!adding || full}
            onClick={() => {
              onChange([...value, adding]);
              setAdding('');
            }}
          >
            Add
          </button>
        </div>
      )}
    </fieldset>
  );
}
