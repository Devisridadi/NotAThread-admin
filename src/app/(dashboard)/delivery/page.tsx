import type { Metadata } from 'next';
import { getDeliveryQueue, OrderTable } from '@/modules/orders';
import { DeliveryManager, getDeliverySetup } from '@/modules/pricing';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Delivery' };

export default async function AdminDeliveryPage() {
  const [{ areas, rules }, queue] = await Promise.all([getDeliverySetup(), getDeliveryQueue()]);
  return (
    <Page title="Delivery" description="Where you deliver, what it costs, and the orders waiting to go out.">
      <DeliveryManager
        areas={areas}
        rules={rules}
        waiting={queue.length}
        queue={<OrderTable orders={queue} caption="Orders ready or out for delivery" empty="Nothing waiting for delivery" />}
      />
    </Page>
  );
}
