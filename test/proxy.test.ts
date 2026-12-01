/** The protection of every admin page (proxy.ts). */
import { NextRequest } from 'next/server';
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { config, proxy } from '@/proxy';

const SITE = 'http://localhost:3002';
const request = (path: string, session?: string, method = 'GET') =>
  new NextRequest(`${SITE}${path}`, { method, headers: session ? { cookie: `nat_admin_session=${session}` } : {} });

const api = vi.fn<typeof fetch>();
const answers = (status: number, setCookie?: string) =>
  api.mockImplementation(async () => {
    const headers = new Headers({ 'content-type': 'application/json' });
    if (setCookie) headers.append('set-cookie', setCookie);
    return new Response(JSON.stringify(status === 200 ? { data: { name: 'Owner' } } : { error: {} }), { status, headers });
  });

const target = (response: Response) => {
  const url = new URL(response.headers.get('location')!);
  return `${url.pathname}${url.search}`;
};
const passed = (response: Response) => response.headers.get('x-middleware-next') === '1';

beforeEach(() => {
  api.mockReset();
  vi.stubGlobal('fetch', api);
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('ADMIN_SKIP_LOGIN', '');
  vi.stubEnv('API_INTERNAL_URL', 'http://api.test');
});

describe('which paths are covered', () => {
  const matches = (url: string) => unstable_doesMiddlewareMatch({ config, url });

  it.each(['/', '/orders', '/orders/NAT-ORD-000001', '/settings', '/audit-logs', '/anything', '/login', '/api/v1/admin/x'])(
    'covers %s',
    (path) => expect(matches(path)).toBe(true),
  );

  it.each(['/_next/static/a.js', '/images/brand/logo.png', '/icon.png'])('leaves %s open', (path) =>
    expect(matches(path)).toBe(false),
  );
});

describe('without a session', () => {
  it('sends every page to sign in, without letting the browser keep the answer', async () => {
    const response = await proxy(request('/orders?status=placed&_rsc=1'));
    expect(response.status).toBe(303);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(target(response)).toBe('/login?next=%2Forders%3Fstatus%3Dplaced');
    expect(target(await proxy(request('/')))).toBe('/login');
    expect(api).not.toHaveBeenCalled();
  });

  it('shows the sign-in page and lets sign-out through', async () => {
    expect(passed(await proxy(request('/login')))).toBe(true);
    expect(passed(await proxy(request('/logout', undefined, 'POST')))).toBe(true);
  });

  it('refuses API calls except signing in and the health check', async () => {
    expect((await proxy(request('/api/v1/admin/orders'))).status).toBe(401);
    expect((await proxy(request('/api/v1/me'))).status).toBe(401);
    expect(passed(await proxy(request('/api/v1/auth/admin/login', undefined, 'POST')))).toBe(true);
    expect(passed(await proxy(request('/api/v1/health')))).toBe(true);
  });
});

describe('with a cookie', () => {
  it('lets a live admin session through and keeps it alive', async () => {
    answers(200, 'nat_admin_session=t; Path=/; HttpOnly');
    const response = await proxy(request('/settings', 't'));
    expect(passed(response)).toBe(true);
    expect(response.headers.get('set-cookie')).toContain('nat_admin_session=t');
    expect(api.mock.calls[0]![0]).toBe('http://api.test/api/v1/auth/admin/me');
  });

  it('sends a signed-in admin away from the sign-in form', async () => {
    answers(200);
    expect(target(await proxy(request('/login', 't')))).toBe('/');
  });

  it.each([401, 403])('refuses a session the API answers %i for', async (status) => {
    answers(status, 'nat_admin_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT');
    const response = await proxy(request('/orders', 'old'));
    expect(target(response)).toBe('/login?next=%2Forders');
    expect(response.headers.get('set-cookie')).toContain('nat_admin_session=;');
  });

  it.each([
    ['the API is down', () => api.mockRejectedValue(new Error('refused'))],
    ['the API fails', () => answers(500)],
    ['no backend is set up', () => vi.stubEnv('API_INTERNAL_URL', '') && vi.stubEnv('VERCEL', '1')],
  ])('is never open when %s', async (_name, arrange) => {
    arrange();
    const response = await proxy(request('/orders', 'forged'));
    expect(target(response)).toBe('/login?next=%2Forders&problem=unavailable');
  });

  it('ignores a cookie from the old temporary sign-in', async () => {
    answers(401);
    expect((await proxy(request('/', 'eyJzdGFydGVkQXQiOjF9.signature'))).status).toBe(303);
  });
});

describe('the skip-sign-in switch', () => {
  it('opens the admin under "npm run dev" only when it is on', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    expect((await proxy(request('/orders'))).status).toBe(303);
    vi.stubEnv('ADMIN_SKIP_LOGIN', 'true');
    expect(passed(await proxy(request('/orders')))).toBe(true);
  });

  it('is ignored by a built admin', async () => {
    vi.stubEnv('ADMIN_SKIP_LOGIN', 'true');
    expect((await proxy(request('/orders'))).status).toBe(303);
  });
});
