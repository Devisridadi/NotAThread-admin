import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';

/*
 * TEMPORARY password gate so a deployed admin app is not open to everyone.
 * It is not the admin sign-in: replace it with real sessions (ARCHITECTURE.md D19) in the admin phase.
 * `npm run dev` is not gated. Any other run is locked until both variables are set.
 */

const digest = (value: string) => createHash('sha256').update(value).digest();

export function proxy(request: NextRequest) {
  if (process.env.NODE_ENV === 'development') return NextResponse.next();

  const user = process.env.ADMIN_GATE_USER;
  const password = process.env.ADMIN_GATE_PASSWORD;
  if (!user || !password) {
    return new NextResponse('Admin is locked. Set ADMIN_GATE_USER and ADMIN_GATE_PASSWORD, then redeploy.', {
      status: 503,
    });
  }

  const [scheme, encoded] = (request.headers.get('authorization') ?? '').split(' ');
  const supplied = scheme === 'Basic' && encoded ? Buffer.from(encoded, 'base64').toString('utf8') : '';
  if (timingSafeEqual(digest(supplied), digest(`${user}:${password}`))) return NextResponse.next();

  return new NextResponse('Sign in required.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Not a Thread Admin", charset="UTF-8"' },
  });
}

export const config = {
  // Static files and the logo stay open; every page and API path is gated.
  matcher: ['/((?!_next/static|_next/image|images/|icon.png|apple-icon.png).*)'],
};
