'use server';

import { apiPaths } from '@nat/contracts/auth';
import type { User } from '@nat/contracts/entities';
import { adminLoginSchema } from '@nat/contracts/identity/schemas';
import { safeInternalPath } from '@nat/contracts/safe-path';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  adminApi,
  adminCookies,
  adminCsrf,
  apiBase,
  SESSION_COOKIE,
  visitorFrom,
} from '@/shared/lib/admin-session';
import { routes } from '@/shared/lib/routes';

export interface SignInState {
  /** The typed email, so it stays in the box after a failed try. */
  user: string;
  error?: string;
  fieldErrors?: { user?: string; password?: string };
}

const NOT_CONNECTED = 'Sign-in is not available: this admin has no backend connected yet.';
const UNREACHABLE = 'Sign-in is not available right now. Check that the backend is running, then try again.';

export async function signIn(_previous: SignInState, data: FormData): Promise<SignInState> {
  const user = String(data.get('user') ?? '').trim();
  const password = String(data.get('password') ?? '');
  const input = adminLoginSchema.safeParse({ email: user, password });
  if (!input.success) {
    const fieldErrors: NonNullable<SignInState['fieldErrors']> = {};
    for (const issue of input.error.issues) {
      fieldErrors[issue.path[0] === 'email' ? 'user' : 'password'] ??= issue.message;
    }
    return { user, fieldErrors };
  }
  if (!apiBase()) return { user, error: NOT_CONNECTED };

  const store = await cookies();
  const visitor = visitorFrom(await headers());
  const session = store.get(SESSION_COOKIE)?.value;
  const csrf = await adminCsrf(session, visitor);
  if (!csrf) return { user, error: UNREACHABLE };

  const answer = await adminApi<User>(apiPaths.adminAuth.login, {
    method: 'POST',
    body: input.data,
    session,
    csrf,
    visitor,
  });
  if (answer.status !== 200) return { user, error: answer.error?.message ?? UNREACHABLE };

  for (const { name, value, options } of adminCookies(answer.setCookies)) store.set(name, value, options);
  // Only a page of this site may be opened afterwards.
  redirect(safeInternalPath(data.get('next')) ?? routes.dashboard());
}
