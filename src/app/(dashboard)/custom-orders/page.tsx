import type { Metadata } from 'next';
import { getRequests, RequestList } from '@/modules/requests';
import { todayInput } from '@/shared/lib/format';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Custom orders' };

export default async function AdminCustomOrdersPage() {
  const requests = await getRequests();
  return (
    <Page
      title="Custom orders"
      description="Custom and bulk requests. Review them, send quotations and turn accepted ones into orders."
    >
      <PreviewNotice />
      <RequestList requests={requests} today={todayInput()} />
    </Page>
  );
}
