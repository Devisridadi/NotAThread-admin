/** The sign-in action and the sign-out route. */
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as logout } from '@/app/logout/route';
import { signIn } from '@/modules/identity/services/session.actions';
import { adminCookies } from '@/shared/lib/admin-session';

const store = { get: vi.fn(), set: vi.fn() };
vi.mock('next/headers', () => ({
  cookies: async () => store,
  headers: async () => new Headers({ 'x-forwarded-for': '203.0.113.9', 'user-agent': 'test' }),
}));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

const api = vi.fn<typeof fetch>();
const json = (status: number, body: object, setCookies: string[] = []) => {
  const headers = new Headers({ 'content-type': 'application/json' });
  for (const cookie of setCookies) headers.append('set-cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
};
const token = () => json(200, { data: { csrfToken: 'csrf-1' } });
const SET = [
  'nat_admin_session=abc; Path=/; Expires=Tue, 01 Dec 2037 10:00:00 GMT; HttpOnly; SameSite=Lax',
  'nat_admin_csrf=def.ghi; Path=/; Expires=Tue, 01 Dec 2037 10:00:00 GMT; SameSite=Lax',
  'unrelated=1; Path=/',
];

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};
const attempt = (extra: Record<string, string> = {}) =>
  signIn({ user: '' }, form({ user: 'owner@example.com', password: 'a-long-password', ...extra }));
const sent = (call: number) => api.mock.calls[call]![1]!.headers as Record<string, string>;

beforeEach(() => {
  api.mockReset();
  store.get.mockReset();
  store.set.mockReset();
  vi.stubGlobal('fetch', api);
  vi.stubEnv('API_INTERNAL_URL', 'http://api.test');
});

describe('signing in', () => {
  it('asks for both fields before calling the API', async () => {
    const state = await signIn({ user: '' }, form({ user: 'not-an-email', password: '' }));
    expect(state.fieldErrors).toEqual({ user: expect.any(String), password: expect.any(String) });
    expect(api).not.toHaveBeenCalled();
  });

  it('sends the token and visitor, keeps only the admin cookies and opens the page asked for', async () => {
    api.mockResolvedValueOnce(token()).mockResolvedValueOnce(json(200, { data: { name: 'Owner' } }, SET));
    await expect(attempt({ next: '/orders?status=placed' })).rejects.toThrow('redirect:/orders?status=placed');
    expect(sent(1)).toMatchObject({ 'X-CSRF-Token': 'csrf-1', 'X-Forwarded-For': '203.0.113.9' });
    expect(sent(1).Cookie).toContain('nat_admin_csrf=csrf-1');
    expect(store.set.mock.calls.map((call) => call[0])).toEqual(['nat_admin_session', 'nat_admin_csrf']);
    expect(store.set.mock.calls[0]![2]).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/' });
    expect(store.set.mock.calls[1]![2]).toMatchObject({ httpOnly: false });
  });

  it.each(['//evil.example', 'https://evil.example', '/..//evil.example'])('never opens another site (%s)', async (next) => {
    api.mockResolvedValueOnce(token()).mockResolvedValueOnce(json(200, { data: {} }, SET));
    await expect(attempt({ next })).rejects.toThrow(/^redirect:\/$/);
  });

  it('shows the API message for a wrong password and keeps the typed email', async () => {
    api.mockResolvedValueOnce(token());
    api.mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHENTICATED', message: 'Not right.' } }));
    await expect(attempt()).resolves.toEqual({ user: 'owner@example.com', error: 'Not right.' });
    expect(store.set).not.toHaveBeenCalled();
  });

  it('says when the backend cannot be reached or is not connected', async () => {
    api.mockRejectedValue(new Error('refused'));
    expect((await attempt()).error).toMatch(/backend is running/);
    vi.stubEnv('API_INTERNAL_URL', '');
    vi.stubEnv('VERCEL', '1');
    expect((await attempt()).error).toMatch(/no backend connected/);
  });
});

describe('signing out', () => {
  const request = (origin = 'http://localhost:3002') =>
    new NextRequest('http://localhost:3002/logout', {
      method: 'POST',
      headers: { cookie: 'nat_admin_session=abc', origin, host: 'localhost:3002' },
    });

  it('ends the session on the server and removes both cookies', async () => {
    api.mockResolvedValueOnce(token()).mockResolvedValueOnce(new Response(null, { status: 204 }));
    const response = await logout(request());
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/login?signedout=1');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(api.mock.calls[1]![0]).toBe('http://api.test/api/v1/auth/admin/logout');
    const cleared = response.headers.getSetCookie().join('\n');
    expect(cleared).toContain('nat_admin_session=;');
    expect(cleared).toContain('nat_admin_csrf=;');
  });

  it('says so when the server could not be told', async () => {
    api.mockRejectedValue(new Error('refused'));
    expect((await logout(request())).headers.get('location')).toBe('/login?signedout=here');
  });

  it('refuses a request from another site', async () => {
    expect((await logout(request('https://evil.example'))).status).toBe(403);
    expect((await logout(request('null'))).status).toBe(403);
    expect(api).not.toHaveBeenCalled();
  });
});

describe('cookies from the API', () => {
  it('reads their attributes', () => {
    expect(adminCookies(['nat_admin_session=a%2Eb; Path=/; HttpOnly; Secure'])).toEqual([
      { name: 'nat_admin_session', value: 'a.b', options: { path: '/', expires: undefined, httpOnly: true, secure: true, sameSite: 'lax' } },
    ]);
    expect(adminCookies(['nat_session=customer; Path=/'])).toEqual([]);
  });
});
