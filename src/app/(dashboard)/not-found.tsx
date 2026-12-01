import Link from 'next/link';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { Page } from '@/shared/ui/page';
import { Panel } from '@/shared/ui/panel';

/** A missing record or address keeps the admin menu. */
export default function DashboardNotFound() {
  return (
    <Page title="Page not found">
      <Panel>
        <EmptyState title="We could not find that page">
          <p>It may have been removed, or the address may be mistyped.</p>
          <Link href={routes.dashboard()} className={buttonClass('primary', 'mt-4')}>
            Back to dashboard
          </Link>
        </EmptyState>
      </Panel>
    </Page>
  );
}
