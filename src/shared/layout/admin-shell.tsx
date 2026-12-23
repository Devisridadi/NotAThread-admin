import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { routes } from '@/shared/lib/routes';
import { AccountBar } from './account-bar';
import { AdminNav } from './admin-nav';

export function AdminShell({ user, children }: { user: string; children: ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="on-dark bg-night text-text-inverse lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        {/* The links scroll on short screens, so the account bar below them is always in view. */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:block lg:min-h-0 lg:flex-1 lg:space-y-4 lg:overflow-y-auto lg:py-5 lg:[scrollbar-color:var(--color-night-plum)_transparent] lg:[scrollbar-width:thin]">
          <Link href={routes.dashboard()} className="inline-flex min-h-11 items-center gap-3">
            <Image
              src="/images/brand/logo-v2.png"
              alt="Not a Thread admin, go to dashboard"
              width={192}
              height={136}
              loading="eager"
              className="h-12 w-auto lg:h-16"
            />
          </Link>
          <AdminNav />
        </div>
        <AccountBar user={user} />
      </aside>
      <main id="main" className="min-w-0">
        {children}
      </main>
    </div>
  );
}
