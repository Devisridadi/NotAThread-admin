import type { Metadata } from 'next';
import { getReportSummary, ReportsView } from '@/modules/reporting';
import { todayInput } from '@/shared/lib/format';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Reports' };

export default async function AdminReportsPage() {
  const today = todayInput();
  // The screen opens on the last three months.
  const [year = 2026, month = 1] = today.split('-').map(Number);
  const from = new Date(Date.UTC(year, month - 3, 1)).toISOString().slice(0, 10);
  const summary = await getReportSummary({ from, to: today });
  return (
    <Page title="Reports" description="Sales, products and payments for any period, with a CSV download.">
      <ReportsView initial={summary} today={today} />
    </Page>
  );
}
