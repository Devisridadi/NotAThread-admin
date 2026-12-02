import type { Metadata } from 'next';
import Link from 'next/link';
import { getLatestOrders, OrderTable } from '@/modules/orders';
import { DashboardView, getAttention, getReportSummary, type AttentionItem } from '@/modules/reporting';
import { todayInput } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function AdminDashboardPage() {
  const [summary, waiting, orders] = await Promise.all([getReportSummary(), getAttention(), getLatestOrders(6)]);

  const attention: AttentionItem[] = [
    { kind: 'order', label: ['new order', 'new orders'], action: 'Confirm so making can start', count: waiting.newOrders, href: routes.section('orders'), urgent: true },
    { kind: 'request', label: ['custom request', 'custom requests'], action: 'Review and send a quotation', count: waiting.openRequests, href: routes.section('custom-orders'), urgent: true },
    { kind: 'email', label: ['email failed', 'emails failed'], action: 'Check the email log and send again', count: waiting.failedEmails, href: routes.section('email-log'), urgent: true },
    { kind: 'stock', label: ['product low on stock', 'products low on stock'], action: 'Restock or pause them', count: waiting.lowStock, href: routes.section('inventory') },
    { kind: 'material', label: ['material low', 'materials low'], action: 'Time to reorder', count: waiting.lowMaterials, href: routes.section('materials') },
    { kind: 'review', label: ['review waiting', 'reviews waiting'], action: 'Approve or reject them', count: waiting.pendingReviews, href: routes.section('reviews') },
    { kind: 'enquiry', label: ['new enquiry', 'new enquiries'], action: 'Reply to the contact form', count: waiting.newEnquiries, href: routes.section('enquiries') },
  ];
  const today = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }).format(new Date());

  return (
    <Page
      title="Dashboard"
      description={`${today}. What needs you, how sales are going and where every order is.`}
      actions={
        <>
          <Link href={routes.section('orders')} className={buttonClass('secondary')}>
            View orders
          </Link>
          <Link href={routes.newProduct()} className={buttonClass('primary')}>
            New product
          </Link>
        </>
      }
    >
      <DashboardView
        summary={summary}
        month={todayInput().slice(0, 7)}
        attention={attention}
        recentOrders={<OrderTable orders={orders} caption="Latest orders" empty="No orders yet" />}
        links={{ orders: routes.section('orders'), reports: routes.section('reports'), products: routes.section('products') }}
      />
    </Page>
  );
}
