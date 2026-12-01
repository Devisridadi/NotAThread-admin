import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { SESSION_COOKIE, signInSkipped, visitorFrom, whoIsAdmin } from './admin-session';

/** The admin for this request, or null when sign-in is needed. Server components and actions only. */
export const currentAdmin = cache(async (): Promise<{ user: string } | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) {
    const { status, data } = await whoIsAdmin(token, visitorFrom(await headers()));
    if (status === 200 && data) return { user: data.name };
  }
  // Local work does not need a sign-in, so there is always someone to show.
  return signInSkipped() ? { user: 'Local work' } : null;
});
