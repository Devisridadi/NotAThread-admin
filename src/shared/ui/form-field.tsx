import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

export const INPUT_CLASS =
  'min-h-11 w-full rounded-xl border border-text-muted/40 bg-surface px-3 text-sm text-text placeholder:text-text-muted/70 aria-invalid:border-danger';

interface LabelProps {
  id: string;
  label: string;
  required?: boolean;
  hideLabel?: boolean;
}

function Label({ id, label, required, hideLabel }: LabelProps) {
  return (
    <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1 block text-sm font-semibold'}>
      {label}
      {!required && !hideLabel && <span className="font-normal text-text-muted"> (optional)</span>}
    </label>
  );
}

function Message({ id, hint, error }: { id: string; hint?: ReactNode; error?: string | null }) {
  if (error)
    return (
      <p id={id} className="mt-1 text-sm text-danger">
        {error}
      </p>
    );
  if (hint)
    return (
      <p id={id} className="mt-1 text-xs text-text-muted">
        {hint}
      </p>
    );
  return null;
}

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  hideLabel?: boolean;
}

/** A labelled input. Marked optional unless `required` is set. */
export function TextField({ label, hint, error, hideLabel, className = '', ...input }: TextFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={className}>
      <Label id={id} label={label} required={input.required} hideLabel={hideLabel} />
      <input
        id={id}
        className={INPUT_CLASS}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? messageId : undefined}
        {...input}
      />
      <Message id={messageId} hint={hint} error={error} />
    </div>
  );
}

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: ReactNode;
  error?: string | null;
}

export function TextAreaField({ label, hint, error, className = '', ...input }: TextAreaFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={className}>
      <Label id={id} label={label} required={input.required} />
      <textarea
        id={id}
        rows={3}
        className={`${INPUT_CLASS} py-2.5`}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? messageId : undefined}
        {...input}
      />
      <Message id={messageId} hint={hint} error={error} />
    </div>
  );
}

export interface Choice<T extends string = string> {
  value: T;
  label: string;
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: readonly Choice[];
  /** Text of a first, empty choice. Leave it out when a value is always chosen. */
  placeholder?: string;
  hint?: ReactNode;
  hideLabel?: boolean;
}

export function SelectField({ label, options, placeholder, hint, hideLabel, className = '', ...select }: SelectFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={className}>
      <Label id={id} label={label} required={select.required ?? placeholder === undefined} hideLabel={hideLabel} />
      <select id={id} className={INPUT_CLASS} aria-describedby={hint ? messageId : undefined} {...select}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <Message id={messageId} hint={hint} />
    </div>
  );
}

interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  hint?: string;
}

export function CheckboxField({ label, hint, className = '', ...input }: CheckboxFieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-3 text-sm">
        <input id={id} type="checkbox" className="size-5 shrink-0 accent-brand" {...input} />
        <span>
          <span className="font-semibold">{label}</span>
          {hint && <span className="block text-xs text-text-muted">{hint}</span>}
        </span>
      </label>
    </div>
  );
}
