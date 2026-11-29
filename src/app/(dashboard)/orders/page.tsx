import type { Metadata } from 'next';
import { getOrders, OrderList } from '@/modules/orders';
import { todayInput } from '@/shared/lib/format';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Orders' };

export default async function AdminOrdersPage() {
  const orders = await getOrders();
  return (
    <Page title="Orders" description="Every shop and custom order. Pick a stage to narrow the list, then open an order to move it along.">
      <PreviewNotice />
      <OrderList orders={orders} today={todayInput()} />
    </Page>
  );
}
