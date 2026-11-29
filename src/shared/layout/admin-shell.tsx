import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { routes } from '@/shared/lib/routes';
import { AdminNav } from './admin-nav';

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="on-dark bg-night text-text-inverse lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:[scrollbar-color:var(--color-night-plum)_transparent] lg:[scrollbar-width:thin]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:block lg:space-y-4 lg:px-4 lg:py-5">
          <Link href={routes.dashboard()} className="inline-flex min-h-11 items-center gap-3">
            <Image
              src="/images/brand/logo.png"
              alt="Not a Thread admin, go to dashboard"
              width={192}
              height={108}
              loading="eager"
              className="h-12 w-auto lg:h-16"
            />
          </Link>
          <AdminNav />
        </div>
      </aside>
      <main id="main" className="min-w-0">
        {children}
      </main>
    </div>
  );
}
