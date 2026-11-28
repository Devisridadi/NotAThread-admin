import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { routes } from '@/shared/lib/routes';
import { ADMIN_NAV } from './nav-links';

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="on-dark bg-night p-5 text-text-inverse">
        <Link href={routes.dashboard()} className="inline-flex min-h-11 items-center">
          <Image src="/images/brand/logo.png" alt="Not a Thread" width={192} height={108} loading="eager" className="h-20 w-auto" />
        </Link>
        <nav aria-label="Admin" className="mt-4">
          <ul className="flex flex-wrap gap-x-4 lg:flex-col">
            {ADMIN_NAV.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="flex min-h-11 items-center text-sm hover:text-gold">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main id="main">{children}</main>
    </div>
  );
}
