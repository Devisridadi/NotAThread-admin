import type { Metadata } from 'next';
import { getDeliveryQueue, OrderTable } from '@/modules/orders';
import { DeliveryManager, getDeliverySetup } from '@/modules/pricing';
import { Page } from '@/shared/ui/page';
import { Panel } from '@/shared/ui/panel';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Delivery' };

export default async function AdminDeliveryPage() {
  const [{ areas, rules }, queue] = await Promise.all([getDeliverySetup(), getDeliveryQueue()]);
  return (
    <Page title="Delivery" description="Where you deliver, what it costs, and the orders waiting to go out.">
      <PreviewNotice />
      <Panel title="Waiting to go out" description="Open an order to add tracking details or mark it delivered." flush>
        <OrderTable orders={queue} caption="Orders ready or out for delivery" empty="Nothing waiting for delivery" />
      </Panel>
      <DeliveryManager areas={areas} rules={rules} />
    </Page>
  );
}
