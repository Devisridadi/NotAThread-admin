import type { Metadata } from 'next';
import Image from 'next/image';
import { AdminLoginForm } from '@/modules/identity';

export const metadata: Metadata = { title: 'Admin sign in' };

export default function AdminLoginPage() {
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
        <div className="mt-6">
          <AdminLoginForm />
        </div>
      </div>
    </div>
  );
}
