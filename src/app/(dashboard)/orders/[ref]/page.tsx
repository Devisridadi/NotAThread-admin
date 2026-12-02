import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getOrder } from '@/modules/orders';
import { getPaymentLedger } from '@/modules/payments';
import { routes } from '@/shared/lib/routes';
import { BackLink } from '@/shared/ui/back-link';
import { Page } from '@/shared/ui/page';
import { OrderScreen } from './order-screen';

type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const order = await getOrder(decodeURIComponent((await params).ref));
  return { title: order ? `Order ${order.ref}` : 'Order not found' };
}

export default async function AdminOrderPage({ params }: Props) {
  const order = await getOrder(decodeURIComponent((await params).ref));
  if (!order) notFound();
  const ledger = await getPaymentLedger(order.id);
  // An order made from a quotation keeps its request's number (D23).
  const customOrderRef = order.type === 'custom' ? order.ref : null;
  return (
    <Page title={`Order ${order.ref}`} back={<BackLink href={routes.section('orders')}>Orders</BackLink>}>
      <OrderScreen order={order} ledger={ledger} customOrderRef={customOrderRef} />
    </Page>
  );
}
