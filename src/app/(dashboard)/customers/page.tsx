import type { Metadata } from 'next';
import { CustomerList, getCustomers, type CustomerStats } from '@/modules/identity';
import { getCustomerTotals } from '@/modules/reporting';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Customers' };

export default async function AdminCustomersPage() {
  const [customers, totals] = await Promise.all([getCustomers(), getCustomerTotals()]);
  const stats: Record<string, CustomerStats> = Object.fromEntries(totals.map(({ userId, ...own }) => [userId, own]));

  return (
    <Page title="Customers" description="Search customers and open one to see their orders, requests and account.">
      <CustomerList customers={customers} stats={stats} />
    </Page>
  );
}
