/**
 * Server code only: the admin's session, which the backend holds (ARCHITECTURE.md D4, D19). The browser
 * keeps an opaque httpOnly cookie; this app passes it to the API and never decides by itself that
 * someone is signed in.
 */
import { API_PREFIX, apiPaths, CSRF_COOKIES, CSRF_HEADER, SESSION_COOKIES, type CsrfTokenResponse } from '@nat/contracts/auth';
import type { User } from '@nat/contracts/entities';
import type { ErrorEnvelope } from '@nat/contracts/errors';

export const SESSION_COOKIE = SESSION_COOKIES.admin;
export const CSRF_COOKIE = CSRF_COOKIES.admin;

/** The backend's address. Locally port 4000; on Vercel nothing until `API_INTERNAL_URL` is set. */
export const apiBase = (): string | null =>
  process.env.API_INTERNAL_URL || (process.env.VERCEL ? null : 'http://localhost:4000');

/**
 * Lets you open the admin on your own computer without signing in. It only works under "npm run dev":
 * a built or deployed admin always asks, whatever the variable says.
 */
export function signInSkipped(): boolean {
  return process.env.NODE_ENV === 'development' && process.env.ADMIN_SKIP_LOGIN === 'true';
}

/** The visitor's address and browser, so the API counts and records them, not this server. */
export interface Visitor {
  forwardedFor: string | null;
  userAgent: string | null;
}

export const visitorFrom = (headers: Pick<Headers, 'get'>): Visitor => ({
  forwardedFor: headers.get('x-forwarded-for'),
  userAgent: headers.get('user-agent'),
});

export interface ApiAnswer<T> {
  /** 0 when no usable answer came back. */
  status: number;
  data: T | null;
  error: ErrorEnvelope['error'] | null;
  /** Cookies the API wants the browser to keep or drop. */
  setCookies: string[];
}

interface ApiRequest {
  method?: 'GET' | 'POST';
  body?: object;
  session?: string;
  csrf?: string;
  visitor: Visitor;
}

export async function adminApi<T>(path: string, request: ApiRequest): Promise<ApiAnswer<T>> {
  const unreachable: ApiAnswer<T> = { status: 0, data: null, error: null, setCookies: [] };
  const base = apiBase();
  if (!base) return unreachable;
  const { method = 'GET', body, session, csrf, visitor } = request;
  const cookie = [
    session && `${SESSION_COOKIE}=${encodeURIComponent(session)}`,
    csrf && `${CSRF_COOKIE}=${encodeURIComponent(csrf)}`,
  ]
    .filter(Boolean)
    .join('; ');
  try {
    const response = await fetch(`${base}${API_PREFIX}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...(csrf ? { [CSRF_HEADER]: csrf } : {}),
        ...(visitor.forwardedFor ? { 'X-Forwarded-For': visitor.forwardedFor } : {}),
        ...(visitor.userAgent ? { 'User-Agent': visitor.userAgent } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    const setCookies = response.headers.getSetCookie();
    const payload = (response.status === 204 ? {} : await response.json().catch(() => null)) as {
      data?: T;
      error?: ErrorEnvelope['error'];
    } | null;
    if (!payload || response.status >= 500) return unreachable;
    return { status: response.status, data: payload.data ?? null, error: payload.error ?? null, setCookies };
  } catch {
    return unreachable;
  }
}

/** Who the cookie belongs to, according to the API. */
export const whoIsAdmin = (session: string, visitor: Visitor) =>
  adminApi<User>(apiPaths.adminAuth.me, { session, visitor });

/** A CSRF token for the session (or for signing in). */
export async function adminCsrf(session: string | undefined, visitor: Visitor): Promise<string | null> {
  const answer = await adminApi<CsrfTokenResponse>(apiPaths.adminAuth.csrf, { session, visitor });
  return answer.data?.csrfToken ?? null;
}

export interface ReceivedCookie {
  name: string;
  value: string;
  options: { path: string; expires?: Date; httpOnly: boolean; secure: boolean; sameSite: 'lax' };
}

/** The admin's two cookies from the API's `Set-Cookie` lines. Anything else is ignored. */
export function adminCookies(setCookies: string[]): ReceivedCookie[] {
  return setCookies.flatMap((line) => {
    const [pair = '', ...attributes] = line.split(';').map((part) => part.trim());
    const at = pair.indexOf('=');
    const name = pair.slice(0, at);
    if (at < 1 || (name !== SESSION_COOKIE && name !== CSRF_COOKIE)) return [];
    const find = (key: string) => attributes.find((item) => item.toLowerCase().startsWith(`${key}=`))?.slice(key.length + 1);
    const has = (key: string) => attributes.some((item) => item.toLowerCase() === key);
    const expires = find('expires');
    return [
      {
        name,
        value: decodeURIComponent(pair.slice(at + 1)),
        options: {
          path: find('path') ?? '/',
          expires: expires ? new Date(expires) : undefined,
          httpOnly: has('httponly'),
          secure: has('secure'),
          sameSite: 'lax' as const,
        },
      },
    ];
  });
}
