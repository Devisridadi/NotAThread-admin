import { apiPaths } from '@nat/contracts/auth';
import { NextResponse, type NextRequest } from 'next/server';
import { adminApi, adminCsrf, CSRF_COOKIE, SESSION_COOKIE, visitorFrom } from '@/shared/lib/admin-session';
import { routes } from '@/shared/lib/routes';

/**
 * Signs this browser out: the session ends on the server and the cookies are removed. A plain form
 * posts here, so it works even if the page script failed.
 */
export async function POST(request: NextRequest) {
  // Another website must not be able to sign the admin out.
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== host)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  const session = request.cookies.get(SESSION_COOKIE)?.value;
  let ended = true;
  if (session) {
    const visitor = visitorFrom(request.headers);
    const csrf = await adminCsrf(session, visitor);
    const answer = csrf
      ? await adminApi(apiPaths.adminAuth.logout, { method: 'POST', session, csrf, visitor })
      : null;
    ended = answer?.status === 204;
  }

  const response = new NextResponse(null, {
    status: 303,
    headers: {
      // Say so honestly when the server could not be told.
      Location: `${routes.login()}?signedout=${ended ? '1' : 'here'}`,
      'Cache-Control': 'no-store',
    },
  });
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(CSRF_COOKIE);
  return response;
}
