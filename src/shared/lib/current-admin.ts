import { cookies } from 'next/headers';
import { adminCredentials, readSessionToken, SESSION_COOKIE, signInSkipped } from './admin-session';

/** The admin for this request, or null when sign-in is needed. Server components and actions only. */
export async function currentAdmin(): Promise<{ user: string } | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = readSessionToken(token, adminCredentials());
  // Local work does not need a sign-in, so there is always someone to show.
  return session ?? (signInSkipped() ? { user: 'Local work' } : null);
}
