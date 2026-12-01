import { LogOut } from 'lucide-react';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { Panel } from '@/shared/ui/panel';

/** The admin account. Its password is set from the command line of the backend (ARCHITECTURE.md D19). */
export function AdminAccount() {
  return (
    <Panel title="Admin account" description="A sign-in ends after 8 hours without use, or 24 hours in total.">
      <div className="flex flex-col gap-4 text-sm">
        <p>
          To change the password, run{' '}
          <code className="break-words font-mono font-semibold">npm run admin:create -- --reset-password</code> in the
          backend folder. Every device is signed out when it changes.
        </p>
        <form action={routes.logout()} method="post">
          <button type="submit" className={buttonClass('secondary')}>
            <LogOut aria-hidden className="size-4" />
            Sign out of this device
          </button>
        </form>
      </div>
    </Panel>
  );
}
