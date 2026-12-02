import type { Metadata } from 'next';
import { getRequests, RequestList } from '@/modules/requests';
import { todayInput } from '@/shared/lib/format';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Custom orders' };

export default async function AdminCustomOrdersPage() {
  const requests = await getRequests();
  return (
    <Page
      title="Custom orders"
      description="Custom and bulk requests. Review them and send quotations; an accepted one becomes an order."
    >
      <RequestList requests={requests} today={todayInput()} />
    </Page>
  );
}
