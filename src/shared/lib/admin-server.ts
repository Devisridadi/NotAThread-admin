/** Server components of the admin: reads from the API with the admin's session. */
import { API_PREFIX } from '@nat/contracts/auth';
import type { ErrorEnvelope } from '@nat/contracts/errors';
import type { Pagination } from '@nat/contracts/envelope';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { apiBase, SESSION_COOKIE, signInSkipped, visitorFrom } from './admin-session';
import { routes } from './routes';

export interface AdminRead<T> {
  data: T;
  pagination: Pagination | null;
}

/** The backend could not be reached or failed: the page shows its error screen, never an empty list. */
export class BackendUnavailable extends Error {
  constructor() {
    super('The shop server did not answer. Check that the backend is running, then reload this page.');
  }
}

async function get<T>(path: string, nullOn404: boolean): Promise<AdminRead<T> | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    // Local work without signing in has no session to ask the API with.
    if (signInSkipped()) throw new Error('Real data needs a signed-in admin: sign in once, or turn off ADMIN_SKIP_LOGIN.');
    redirect(routes.login());
  }
  const base = apiBase();
  if (!base) throw new BackendUnavailable();
  const visitor = visitorFrom(await headers());
  let response: Response;
  try {
    response = await fetch(`${base}${API_PREFIX}${path}`, {
      headers: {
        Accept: 'application/json',
        Cookie: `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
        ...(visitor.forwardedFor ? { 'X-Forwarded-For': visitor.forwardedFor } : {}),
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new BackendUnavailable();
  }
  if (response.status === 401 || response.status === 403) redirect(routes.login());
  if (response.status === 404 && nullOn404) return null;
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ErrorEnvelope | null;
    throw new Error(body?.error.message ?? new BackendUnavailable().message);
  }
  const body = (await response.json()) as { data: T; meta?: { pagination?: Pagination } };
  return { data: body.data, pagination: body.meta?.pagination ?? null };
}

/** One read for each request, however many components ask. */
export const readAsAdmin = cache(async <T>(path: string): Promise<AdminRead<T>> => (await get<T>(path, false))!);
export const readOptionalAsAdmin = cache(async <T>(path: string): Promise<AdminRead<T> | null> => get<T>(path, true));
