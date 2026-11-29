import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getOrder } from '@/modules/orders';
import { getPaymentsForOrder } from '@/modules/payments';
import { routes } from '@/shared/lib/routes';
import { BackLink } from '@/shared/ui/back-link';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';
import { OrderScreen } from './order-screen';

type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const order = await getOrder(decodeURIComponent((await params).ref));
  return { title: order ? `Order ${order.ref}` : 'Order not found' };
}

export default async function AdminOrderPage({ params }: Props) {
  const order = await getOrder(decodeURIComponent((await params).ref));
  if (!order) notFound();
  const { payments, refunds } = await getPaymentsForOrder(order.id);
  // Custom request ids are "co-<ref>" in the sample data.
  const customOrderRef = order.customOrderId ? order.customOrderId.replace(/^co-/, '') : null;
  return (
    <Page title={`Order ${order.ref}`} back={<BackLink href={routes.section('orders')}>Orders</BackLink>}>
      <PreviewNotice />
      <OrderScreen order={order} payments={payments} refunds={refunds} customOrderRef={customOrderRef} />
    </Page>
  );
}
