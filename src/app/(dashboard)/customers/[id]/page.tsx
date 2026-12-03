import { IndianRupee, PencilRuler, ShoppingBag, Wallet } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CustomerDetail, getCustomer } from '@/modules/identity';
import { getOrdersForCustomer, OrderTable } from '@/modules/orders';
import { getRequestsForCustomer, RequestTable } from '@/modules/requests';
import { formatInr, plural } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { BackLink } from '@/shared/ui/back-link';
import { buttonClass } from '@/shared/ui/button-styles';
import { Page } from '@/shared/ui/page';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';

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
    <Page
      title={customer.name}
      back={<BackLink href={routes.section('customers')}>Customers</BackLink>}
      actions={
        <Link href={routes.newOrder(customer.id)} className={buttonClass('primary')}>
          Add WhatsApp order
        </Link>
      }
    >
      <SummaryCards>
        <SummaryCard
          icon={ShoppingBag}
          label="Orders"
          value={orders.length}
          note={orders.length > kept.length ? `${orders.length - kept.length} cancelled` : 'None cancelled'}
        />
        <SummaryCard icon={Wallet} label="Paid so far" value={formatInr(spent)} note="After refunds" />
        <SummaryCard
          icon={IndianRupee}
          label="Balance due"
          value={formatInr(due)}
          note={due > 0 ? <span className="font-semibold text-warning">Still to collect</span> : 'Nothing owed'}
        />
        <SummaryCard
          icon={PencilRuler}
          label="Custom requests"
          value={requests.length}
          note={requests.length > 0 ? `${plural(requests.length, 'request')} in all` : 'None yet'}
        />
      </SummaryCards>
      <CustomerDetail
        customer={customer}
        orders={<OrderTable orders={orders} caption={`Orders by ${customer.name}`} empty="No orders yet" />}
        requests={<RequestTable requests={requests} />}
      />
    </Page>
  );
}
