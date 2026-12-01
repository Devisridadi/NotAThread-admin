'use client';

import Link from 'next/link';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { Page } from '@/shared/ui/page';
import { Panel } from '@/shared/ui/panel';

/** A failed admin screen keeps the menu. */
export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Page title="Something went wrong">
      <Panel>
        <EmptyState title="We could not load this page">
          <p>Please try again.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={reset} className={buttonClass()}>
              Try again
            </button>
            <Link href={routes.dashboard()} className={buttonClass('secondary')}>
              Back to dashboard
            </Link>
          </div>
        </EmptyState>
      </Panel>
    </Page>
  );
}
