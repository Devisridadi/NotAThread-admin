import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { AdminLoginForm } from '@/modules/identity';
import { adminCredentials, signInSkipped } from '@/shared/lib/admin-session';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';

export const metadata: Metadata = { title: 'Admin sign in' };

type Props = { searchParams: Promise<{ next?: string | string[]; signedout?: string | string[] }> };

export default async function AdminLoginPage({ searchParams }: Props) {
  const { next, signedout } = await searchParams;
  const ready = adminCredentials() !== null;

  return (
    <div className="on-dark flex min-h-screen items-center justify-center bg-night px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl bg-surface p-7 text-text shadow-xl [--color-focus-ring:var(--color-brand)]">
        <Image
          src="/images/brand/logo.png"
          alt="Not a Thread"
          width={192}
          height={108}
          loading="eager"
          className="mx-auto h-20 w-auto rounded-xl bg-night p-2"
        />
        <h1 className="mt-5 text-center text-3xl font-semibold text-brand">Admin sign in</h1>
        <p className="mt-1 text-center text-sm text-text-muted">For the shop owner only.</p>
        {signedout && (
          <p role="status" className="mt-5 rounded-xl border border-success/40 bg-success/5 p-3 text-sm font-semibold text-success">
            You have signed out.
          </p>
        )}
        {!ready && (
          <p role="alert" className="mt-5 rounded-xl border border-warning/40 bg-warning/5 p-3 text-sm text-warning">
            Sign-in is not set up. Set <code className="font-mono font-semibold">ADMIN_GATE_USER</code> and{' '}
            <code className="font-mono font-semibold">ADMIN_GATE_PASSWORD</code> on the server, then restart or redeploy.
          </p>
        )}
        <div className="mt-6">
          <AdminLoginForm next={typeof next === 'string' ? next : ''} />
        </div>
        {/* Only under "npm run dev" with the switch on; a built admin never shows this. */}
        {signInSkipped() && (
          <div className="mt-4 border-t border-border pt-4">
            <Link href={routes.dashboard()} className={buttonClass('secondary', 'w-full')}>
              Continue without signing in
            </Link>
            <p className="mt-2 text-center text-xs text-text-muted">For work on this computer only.</p>
          </div>
        )}
      </div>
    </div>
  );
}
