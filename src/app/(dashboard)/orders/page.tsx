import type { Metadata } from 'next';
import { getOrders, OrderList } from '@/modules/orders';
import Link from 'next/link';
import { todayInput } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Orders' };

export default async function AdminOrdersPage() {
  const orders = await getOrders();
  return (
    <Page title="Orders" description="Every shop and custom order. Pick a stage to narrow the list, then open an order to move it along."
      actions={
        <Link href={routes.newOrder()} className={buttonClass('primary')}>
          Add WhatsApp order
        </Link>
      }
    >
      <OrderList orders={orders} today={todayInput()} />
    </Page>
  );
}
