'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { buttonClass, type ButtonVariant } from './button-styles';
import { INPUT_CLASS } from './form-field';

interface ConfirmDialogProps {
  /** Content of the button that opens the dialog. */
  trigger: ReactNode;
  triggerVariant?: ButtonVariant;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** Sensitive actions need a typed reason, which goes into the audit log (ARCHITECTURE.md D14). */
  requireReason?: boolean;
  disabled?: boolean;
  onConfirm: (reason: string) => void;
}

/** Asks before a sensitive or hard-to-undo action. Uses the native dialog, so focus and Escape work. */
export function ConfirmDialog({
  trigger,
  triggerVariant = 'secondary',
  title,
  description,
  confirmLabel,
  danger = false,
  requireReason = false,
  disabled = false,
  onConfirm,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  const reset = () => {
    setReason('');
    setError(null);
  };

  const confirm = () => {
    if (requireReason && reason.trim().length < 5) {
      setError('Write a reason of at least 5 characters. It is kept in the audit log.');
      return;
    }
    onConfirm(reason.trim());
    ref.current?.close();
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => ref.current?.showModal()}
        className={buttonClass(triggerVariant)}
      >
        {trigger}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`${id}-title`}
        onClose={reset}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-0 text-text backdrop:bg-night/60"
      >
        <div className="p-6">
          <h2 id={`${id}-title`} className="font-sans text-lg font-semibold">
            {title}
          </h2>
          {description && <div className="mt-2 text-sm text-text-muted">{description}</div>}
          {requireReason && (
            <div className="mt-4">
              <label htmlFor={`${id}-reason`} className="mb-1 block text-sm font-semibold">
                Reason
              </label>
              <textarea
                id={`${id}-reason`}
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                className={`${INPUT_CLASS} py-2.5`}
              />
              {error && (
                <p id={`${id}-error`} className="mt-1 text-sm text-danger">
                  {error}
                </p>
              )}
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => ref.current?.close()} className={buttonClass('secondary')}>
              Cancel
            </button>
            <button type="button" onClick={confirm} className={buttonClass(danger ? 'danger' : 'primary')}>
              {confirmLabel}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
