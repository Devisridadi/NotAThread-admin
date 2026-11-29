import { cookies } from 'next/headers';
import { adminCredentials, readSessionToken, SESSION_COOKIE, type AdminSession } from './admin-session';

/** The signed-in admin for this request, or null. Server components and actions only. */
export async function currentAdmin(): Promise<AdminSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return readSessionToken(token, adminCredentials());
}
