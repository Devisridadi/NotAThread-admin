import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, signInSkipped, visitorFrom, whoIsAdmin } from '@/shared/lib/admin-session';
import { routes } from '@/shared/lib/routes';

/**
 * Sends the browser elsewhere without letting it remember the answer. A remembered redirect, replayed
 * by the Back button after signing out, would bounce between the dashboard and the sign-in page.
 */
function redirectTo(url: URL, setCookies: string[] = []) {
  const response = NextResponse.redirect(url, 303);
  response.headers.set('Cache-Control', 'no-store');
  return withCookies(response, setCookies);
}

function withCookies(response: NextResponse, setCookies: string[]) {
  for (const cookie of setCookies) response.headers.append('Set-Cookie', cookie);
  return response;
}

/** API paths that work without a session: signing in and out, and the health check. */
const openApi = (pathname: string) =>
  pathname.startsWith('/api/v1/auth/admin/') || pathname === '/api/v1/health';

/*
 * Every page needs a live admin session, which the API confirms on each request; only signing in and
 * signing out are open. Without a reachable backend nobody gets in. The dashboard layout checks again,
 * and the API checks every call for itself.
 */
export async function proxy(request: NextRequest) {
  // Local work: every page opens. The sign-in page and Sign out still work, but are never forced.
  if (signInSkipped()) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (pathname === routes.logout()) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (pathname.startsWith('/api/')) {
    // Passed on to the API, which decides. A call with no session at all is refused here already.
    if (openApi(pathname) || token) return NextResponse.next();
    return NextResponse.json(
      { error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.', requestId: crypto.randomUUID() } },
      { status: 401 },
    );
  }

  const answer = token ? await whoIsAdmin(token, visitorFrom(request.headers)) : null;
  const signedIn = answer?.status === 200;

  if (pathname === routes.login()) {
    // Someone already signed in has no use for the form.
    if (signedIn && request.method === 'GET') {
      return redirectTo(new URL(routes.dashboard(), request.url), answer.setCookies);
    }
    return withCookies(NextResponse.next(), answer?.setCookies ?? []);
  }

  if (!signedIn) {
    const login = new URL(routes.login(), request.url);
    const query = new URLSearchParams(search);
    query.delete('_rsc');
    const asked = `${pathname}${query.size > 0 ? `?${query}` : ''}`;
    if (asked !== routes.dashboard()) login.searchParams.set('next', asked);
    if (answer?.status === 0) login.searchParams.set('problem', 'unavailable');
    return redirectTo(login, answer?.setCookies ?? []);
  }

  // A session that is in use is kept alive.
  return withCookies(NextResponse.next(), answer.setCookies);
}

export const config = {
  // Static files and the logo stay open for the sign-in page.
  matcher: ['/((?!_next/static|_next/image|images/|icon.png|apple-icon.png).*)'],
};
