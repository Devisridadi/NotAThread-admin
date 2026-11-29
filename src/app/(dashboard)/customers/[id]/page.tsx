import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CustomerDetail, getCustomer } from '@/modules/identity';
import { getOrdersForCustomer, OrderTable } from '@/modules/orders';
import { getRequestsForCustomer, RequestTable } from '@/modules/requests';
import { formatInr } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { BackLink } from '@/shared/ui/back-link';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const customer = await getCustomer(decodeURIComponent((await params).id));
  return { title: customer ? customer.name : 'Customer not found' };
}

export default async function AdminCustomerPage({ params }: Props) {
  const customer = await getCustomer(decodeURIComponent((await params).id));
  if (!customer) notFound();
  const [orders, requests] = await Promise.all([getOrdersForCustomer(customer.id), getRequestsForCustomer(customer.id)]);
  const kept = orders.filter((order) => order.status !== 'cancelled');
  const spent = kept.reduce((sum, order) => sum + order.paidPaise - order.refundedPaise, 0);
  const due = kept.reduce((sum, order) => sum + order.balancePaise, 0);

  return (
    <Page title={customer.name} back={<BackLink href={routes.section('customers')}>Customers</BackLink>}>
      <PreviewNotice />
      <CustomerDetail
        customer={customer}
        summary={[
          { label: 'Paid so far', value: formatInr(spent) },
          { label: 'Balance due', value: formatInr(due) },
        ]}
        orders={<OrderTable orders={orders} caption={`Orders by ${customer.name}`} empty="No orders yet" />}
        requests={<RequestTable requests={requests} />}
      />
    </Page>
  );
}
