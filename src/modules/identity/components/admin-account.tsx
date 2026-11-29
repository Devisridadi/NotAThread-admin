import { LogOut } from 'lucide-react';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { Panel } from '@/shared/ui/panel';

/** The one admin account. Its password lives in the server settings until the backend holds accounts. */
export function AdminAccount() {
  return (
    <Panel title="Admin account" description="A sign-in ends after 8 hours without use, or 24 hours in total.">
      <div className="flex flex-col gap-4 text-sm">
        <p>
          To change the password, change <code className="font-mono font-semibold">ADMIN_GATE_PASSWORD</code> in the server
          settings, then restart or redeploy. Every device is signed out when it changes.
        </p>
        <p className="text-text-muted">
          On this computer the setting is in the <code className="font-mono">.env.local</code> file of the admin folder.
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
