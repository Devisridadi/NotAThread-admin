'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  adminCredentials,
  createSessionToken,
  matchesCredentials,
  SESSION_COOKIE,
  sessionCookieOptions,
} from '@/shared/lib/admin-session';
import { routes } from '@/shared/lib/routes';
import { clearFailures, minutesLocked, recordFailure } from './sign-in-limit';

export interface SignInState {
  /** Typed user name, so it stays in the box after a failed try. */
  user: string;
  error?: string;
  fieldErrors?: { user?: string; password?: string };
}

/** Only a path on this site may be opened after signing in. */
function safePath(value: string): string {
  try {
    const url = new URL(value, 'http://admin.invalid');
    return url.host === 'admin.invalid' && value.startsWith('/') ? `${url.pathname}${url.search}` : routes.dashboard();
  } catch {
    return routes.dashboard();
  }
}

export async function signIn(_previous: SignInState, data: FormData): Promise<SignInState> {
  const user = String(data.get('user') ?? '').trim();
  const password = String(data.get('password') ?? '');
  const fieldErrors: NonNullable<SignInState['fieldErrors']> = {};
  if (!user) fieldErrors.user = 'Enter the admin email or user name.';
  if (!password) fieldErrors.password = 'Enter your password.';
  if (fieldErrors.user || fieldErrors.password) return { user, fieldErrors };

  const credentials = adminCredentials();
  if (!credentials) return { user, error: 'Sign-in is not set up on this server yet.' };

  const address = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const locked = minutesLocked(address);
  if (locked) return { user, error: `Too many wrong tries. Try again in ${locked} minutes.` };

  if (!matchesCredentials(credentials, user, password)) {
    recordFailure(address);
    return { user, error: 'That email or password is not right.' };
  }

  clearFailures(address);
  (await cookies()).set(SESSION_COOKIE, createSessionToken(credentials), sessionCookieOptions());
  redirect(safePath(String(data.get('next') ?? '')));
}
