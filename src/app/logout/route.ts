import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/shared/lib/admin-session';
import { routes } from '@/shared/lib/routes';

/** Signs this browser out. A plain form posts here, so it works even if the page script failed. */
export function POST(request: NextRequest) {
  // Another website must not be able to sign the admin out.
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (origin && new URL(origin).host !== host) return new NextResponse('Forbidden', { status: 403 });

  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: `${routes.login()}?signedout=1`, 'Cache-Control': 'no-store' },
  });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
