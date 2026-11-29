import { NextResponse, type NextRequest } from 'next/server';
import {
  adminCredentials,
  createSessionToken,
  needsRenewal,
  readSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions,
  signInSkipped,
} from '@/shared/lib/admin-session';
import { routes } from '@/shared/lib/routes';

/**
 * Sends the browser elsewhere without letting it remember the answer. A remembered redirect, replayed
 * by the Back button after signing out, would bounce between the dashboard and the sign-in page.
 */
function redirectTo(url: URL) {
  const response = NextResponse.redirect(url, 303);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

/*
 * Every page and API path needs an admin session; only signing in and signing out are open.
 * The dashboard layout checks again, and the API will enforce authorization itself.
 */
export function proxy(request: NextRequest) {
  // Local work: every page opens. The sign-in page and Sign out still work, but are never forced.
  if (signInSkipped()) return NextResponse.next();

  const credentials = adminCredentials();
  const session = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value, credentials);
  const { pathname, search } = request.nextUrl;

  if (pathname === routes.logout()) return NextResponse.next();

  if (pathname === routes.login()) {
    // Someone already signed in has no use for the form.
    if (session && request.method === 'GET') return redirectTo(new URL(routes.dashboard(), request.url));
    return NextResponse.next();
  }

  if (!session) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.', requestId: crypto.randomUUID() } },
        { status: 401 },
      );
    }
    const login = new URL(routes.login(), request.url);
    if (pathname !== routes.dashboard()) login.searchParams.set('next', `${pathname}${search}`);
    return redirectTo(login);
  }

  const response = NextResponse.next();
  if (credentials && needsRenewal(session)) {
    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken(credentials, session.startedAt),
      sessionCookieOptions(session.startedAt),
    );
  }
  return response;
}

export const config = {
  // Static files and the logo stay open for the sign-in page.
  matcher: ['/((?!_next/static|_next/image|images/|icon.png|apple-icon.png).*)'],
};
