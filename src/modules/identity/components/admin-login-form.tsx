'use client';

import { Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { TextField } from '@/shared/ui/form-field';

/** Admin sign-in (ARCHITECTURE.md D19). Not connected: POST /auth/admin/login does not exist yet. */
export function AdminLoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [done, setDone] = useState(false);

  return (
    <form
      {...previewSubmit((data) => {
        const email = text(data, 'email');
        const password = String(data.get('password') ?? '');
        const next: typeof errors = {};
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Enter the admin email address.';
        if (!password) next.password = 'Enter your password.';
        setErrors(next);
        setDone(Object.keys(next).length === 0);
      })}
      noValidate
      className="flex flex-col gap-4"
    >
      <TextField label="Email" name="email" type="email" autoComplete="username" required error={errors.email} />
      <div className="relative">
        <TextField
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          required
          error={errors.password}
          className="[&_input]:pr-12"
        />
        <button
          type="button"
          onClick={() => setShowPassword((value) => !value)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          aria-pressed={showPassword}
          className="absolute right-0 top-6 inline-flex size-11 items-center justify-center text-text-muted hover:text-brand"
        >
          {showPassword ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
        </button>
      </div>
      <button type="submit" className={buttonClass('primary', 'w-full')}>
        Sign in
      </button>
      <div role="status">
        {done && (
          <p className="rounded-xl border border-info/30 bg-info/5 p-3 text-sm text-info">
            Sign-in is not connected yet, so nothing was checked.{' '}
            <Link href={routes.dashboard()} className="font-semibold underline">
              Open the dashboard
            </Link>
          </p>
        )}
      </div>
      <p className="text-xs text-text-muted">
        Forgot the password? Reset it on the server with the admin script. There is no public reset for admin accounts.
      </p>
    </form>
  );
}
