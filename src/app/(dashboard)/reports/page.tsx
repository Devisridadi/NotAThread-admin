import type { Metadata } from 'next';
import { getSaleFacts, ReportsView } from '@/modules/reporting';
import { todayInput } from '@/shared/lib/format';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Reports' };

export default async function AdminReportsPage() {
  const facts = await getSaleFacts();
  return (
    <Page title="Reports" description="Sales, products and payments for any period, with a CSV download.">
      <PreviewNotice>Numbers are made up so the screen can be checked. Nothing is connected yet.</PreviewNotice>
      <ReportsView facts={facts} today={todayInput()} />
    </Page>
  );
}
