import { LogOut } from 'lucide-react';
import { routes } from '@/shared/lib/routes';

/** Who is signed in, with the way out. */
export function AccountBar({ user }: { user: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-text-inverse/15 px-4 py-2 lg:flex-col lg:items-stretch lg:py-4">
      <p className="min-w-0 text-xs text-lavender">
        Signed in as
        <span className="block truncate text-sm font-semibold text-text-inverse" title={user}>
          {user}
        </span>
      </p>
      <form action={routes.logout()} method="post" className="shrink-0">
        <button
          type="submit"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-text-inverse/30 px-4 text-sm font-semibold transition-colors hover:border-gold hover:text-gold"
        >
          <LogOut aria-hidden className="size-4" />
          Sign out
        </button>
      </form>
    </div>
  );
}
