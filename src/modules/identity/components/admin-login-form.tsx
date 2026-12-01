'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useActionState, useState } from 'react';
import { buttonClass } from '@/shared/ui/button-styles';
import { TextField } from '@/shared/ui/form-field';
import { signIn } from '../services/session.actions';

/** `next` is the page the admin asked for before being sent here. */
export function AdminLoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, { user: '' });
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      {state.error && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 p-3 text-sm font-semibold text-danger">
          {state.error}
        </p>
      )}
      <TextField
        label="Email"
        name="user"
        type="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        defaultValue={state.user}
        error={state.fieldErrors?.user}
      />
      <div className="relative">
        <TextField
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          required
          error={state.fieldErrors?.password}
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
      <button type="submit" disabled={pending} className={buttonClass('primary', 'w-full')}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
      <p className="text-xs text-text-muted">
        Forgot the password? A new one is set on the server that runs the backend. Admin accounts have no public reset.
      </p>
    </form>
  );
}
