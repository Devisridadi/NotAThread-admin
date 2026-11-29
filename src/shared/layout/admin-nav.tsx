'use client';

import { LogOut, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { routes } from '@/shared/lib/routes';
import { ADMIN_NAV } from './nav-links';

function isActive(pathname: string, href: string): boolean {
  if (href === routes.dashboard()) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Side navigation. On small screens it folds behind a Menu button. */
export function AdminNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the menu after moving to another page.
  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="admin-nav"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-text-inverse/30 px-4 text-sm font-semibold lg:hidden"
      >
        {open ? <X aria-hidden className="size-4" /> : <Menu aria-hidden className="size-4" />}
        Menu
      </button>
      <nav
        id="admin-nav"
        aria-label="Admin"
        className={`${open ? 'block' : 'hidden'} basis-full pb-2 lg:block lg:pb-0`}
      >
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-1">
          {ADMIN_NAV.map((group) => (
            <div key={group.label}>
              <p className="px-3 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-lavender">{group.label}</p>
              <ul className="mt-1">
                {group.links.map(({ label, href, icon: Icon }) => {
                  const active = isActive(pathname, href);
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
                          active ? 'bg-text-inverse/12 font-semibold text-gold' : 'hover:bg-text-inverse/8 hover:text-gold'
                        }`}
                      >
                        <Icon aria-hidden className="size-4 shrink-0" />
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <Link
          href={routes.login()}
          className="mt-4 flex min-h-11 items-center gap-3 rounded-xl border-t border-text-inverse/15 px-3 pt-2 text-sm hover:text-gold"
        >
          <LogOut aria-hidden className="size-4" />
          Sign out
        </Link>
      </nav>
    </>
  );
}
