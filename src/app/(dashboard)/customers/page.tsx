import type { Metadata } from 'next';
import { CustomerList, getCustomers, type CustomerStats } from '@/modules/identity';
import { getOrders } from '@/modules/orders';
import { getRequests } from '@/modules/requests';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Customers' };

export default async function AdminCustomersPage() {
  const [customers, orders, requests] = await Promise.all([getCustomers(), getOrders(), getRequests()]);
  const stats: Record<string, CustomerStats> = {};
  const entry = (id: string) => (stats[id] ??= { orders: 0, spentPaise: 0, duePaise: 0, requests: 0 });
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    const own = entry(order.userId);
    own.orders += 1;
    own.spentPaise += order.paidPaise - order.refundedPaise;
    own.duePaise += order.balancePaise;
  }
  for (const request of requests) entry(request.userId).requests += 1;

  return (
    <Page title="Customers" description="Search customers and open one to see their orders, requests and account.">
      <PreviewNotice />
      <CustomerList customers={customers} stats={stats} />
    </Page>
  );
}
