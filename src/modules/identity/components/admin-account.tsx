'use client';

import { useState } from 'react';
import { previewSubmit } from '@/shared/lib/preview-submit';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';

/** Password change and session controls for the one admin account. */
export function AdminAccount() {
  const [errors, setErrors] = useState<{ current?: string; next?: string; repeat?: string }>({});
  const [flash, showFlash] = useFlash();

  return (
    <Panel title="Admin account" description="Sessions end after 8 hours idle or 24 hours in total.">
      <Flash message={flash} />
      <form
        {...previewSubmit((data, form) => {
          const current = String(data.get('current') ?? '');
          const next = String(data.get('next') ?? '');
          const repeat = String(data.get('repeat') ?? '');
          const problems: typeof errors = {};
          if (!current) problems.current = 'Enter your current password.';
          if (next.length < 12) problems.next = 'Use at least 12 characters.';
          else if (next === current) problems.next = 'Choose a password different from the current one.';
          if (repeat !== next) problems.repeat = 'The two new passwords do not match.';
          setErrors(problems);
          if (Object.keys(problems).length === 0) {
            form.reset();
            showFlash('Password changed. Other devices are signed out.');
          }
        })}
        noValidate
        className="grid gap-3 md:grid-cols-3"
      >
        <TextField label="Current password" name="current" type="password" autoComplete="current-password" required error={errors.current} />
        <TextField
          label="New password"
          name="next"
          type="password"
          autoComplete="new-password"
          required
          error={errors.next}
          hint="At least 12 characters"
        />
        <TextField label="Repeat new password" name="repeat" type="password" autoComplete="new-password" required error={errors.repeat} />
        <div className="md:col-span-3">
          <button type="submit" className={buttonClass('primary')}>
            Change password
          </button>
        </div>
      </form>
      <div className="mt-5 border-t border-border pt-4">
        <ConfirmDialog
          trigger="Sign out everywhere"
          title="Sign out of every device?"
          description="Every admin session ends, including this one. You will need to sign in again."
          confirmLabel="Sign out everywhere"
          onConfirm={() => showFlash('All sessions would be signed out')}
        />
      </div>
    </Panel>
  );
}
