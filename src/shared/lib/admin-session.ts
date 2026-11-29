import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';

/*
 * TEMPORARY sign-in for one admin, until the backend has accounts and server-side sessions
 * (ARCHITECTURE.md D4, D19). The user name and password come from the server's environment and the
 * browser holds a signed, httpOnly cookie. Server code only.
 *
 * Without a session store, signing out clears this browser's cookie. Changing the password ends
 * every session.
 */

export const SESSION_COOKIE = 'nat_admin_session';
const IDLE_SECONDS = 8 * 60 * 60;
const ABSOLUTE_SECONDS = 24 * 60 * 60;
/** While the admin is active the cookie is renewed at most this often. */
const RENEW_AFTER_SECONDS = 5 * 60;

export interface AdminCredentials {
  user: string;
  password: string;
}

export interface AdminSession {
  user: string;
  startedAt: number;
  seenAt: number;
}

/** Null until both variables are set. Nobody can sign in then. */
export function adminCredentials(): AdminCredentials | null {
  const user = process.env.ADMIN_GATE_USER?.trim();
  const password = process.env.ADMIN_GATE_PASSWORD;
  return user && password ? { user, password } : null;
}

/**
 * Lets you open the admin on your own computer without signing in. It only works under "npm run dev":
 * a built or deployed admin always asks, whatever the variable says.
 */
export function signInSkipped(): boolean {
  return process.env.NODE_ENV === 'development' && process.env.ADMIN_SKIP_LOGIN === 'true';
}

const digest = (value: string) => createHash('sha256').update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
const now = () => Math.floor(Date.now() / 1000);

export function matchesCredentials(credentials: AdminCredentials, user: string, password: string): boolean {
  const userMatches = same(user.trim().toLowerCase(), credentials.user.toLowerCase());
  const passwordMatches = same(password, credentials.password);
  return userMatches && passwordMatches;
}

let cachedKey: { source: string; key: Buffer } | null = null;

/** Slow to work out on purpose, so a copied cookie is of little help in guessing the password. */
function signingKey({ user, password }: AdminCredentials): Buffer {
  const source = `${user}\n${password}`;
  if (cachedKey?.source !== source) cachedKey = { source, key: scryptSync(source, 'nat-admin-session', 32) };
  return cachedKey.key;
}

const sign = (payload: string, credentials: AdminCredentials) =>
  createHmac('sha256', signingKey(credentials)).update(payload).digest('base64url');

/** A fresh token. Pass the original start time when renewing, so the 24 hour limit still counts. */
export function createSessionToken(credentials: AdminCredentials, startedAt = now()): string {
  const payload = Buffer.from(JSON.stringify({ startedAt, seenAt: now() })).toString('base64url');
  return `${payload}.${sign(payload, credentials)}`;
}

/** The session in a cookie, or null when it is missing, altered or out of date. */
export function readSessionToken(token: string | undefined, credentials: AdminCredentials | null): AdminSession | null {
  if (!token || !credentials) return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined) return null;
  if (!same(signature, sign(payload, credentials))) return null;
  try {
    const { startedAt, seenAt } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<AdminSession>;
    if (typeof startedAt !== 'number' || typeof seenAt !== 'number') return null;
    if (now() - seenAt > IDLE_SECONDS || now() - startedAt > ABSOLUTE_SECONDS) return null;
    return { user: credentials.user, startedAt, seenAt };
  } catch {
    return null;
  }
}

export const needsRenewal = (session: AdminSession) => now() - session.seenAt > RENEW_AFTER_SECONDS;

export function sessionCookieOptions(startedAt = now()) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: Math.max(0, Math.min(IDLE_SECONDS, startedAt + ABSOLUTE_SECONDS - now())),
  };
}
