import type { Metadata } from 'next';
import Link from 'next/link';
import { getEnquiryCounts } from '@/modules/content';
import { getStockAlerts } from '@/modules/inventory';
import { getEmailProblems } from '@/modules/notifications';
import { getOrders, OrderTable } from '@/modules/orders';
import { DashboardView, getSaleFacts, summarise, type AttentionItem } from '@/modules/reporting';
import { getRequests } from '@/modules/requests';
import { getReviewCounts } from '@/modules/reviews';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function AdminDashboardPage() {
  const [facts, orders, requests, reviews, stock, email, enquiries] = await Promise.all([
    getSaleFacts(),
    getOrders(),
    getRequests(),
    getReviewCounts(),
    getStockAlerts(),
    getEmailProblems(),
    getEnquiryCounts(),
  ]);

  const attention: AttentionItem[] = [
    {
      kind: 'order',
      label: ['new order', 'new orders'],
      action: 'Confirm so making can start',
      count: orders.filter((order) => order.status === 'placed').length,
      href: routes.section('orders'),
      urgent: true,
    },
    {
      kind: 'request',
      label: ['custom request', 'custom requests'],
      action: 'Review and send a quotation',
      count: requests.filter((request) => request.status === 'submitted' || request.status === 'under_review').length,
      href: routes.section('custom-orders'),
      urgent: true,
    },
    {
      kind: 'email',
      label: ['email failed', 'emails failed'],
      action: 'Check the email log and send again',
      count: email.failed,
      href: routes.section('email-log'),
      urgent: true,
    },
    { kind: 'stock', label: ['product low on stock', 'products low on stock'], action: 'Restock or pause them', count: stock.low + stock.out, href: routes.section('inventory') },
    { kind: 'material', label: ['material low', 'materials low'], action: 'Time to reorder', count: stock.materialsLow, href: routes.section('materials') },
    { kind: 'review', label: ['review waiting', 'reviews waiting'], action: 'Approve or reject them', count: reviews.pending, href: routes.section('reviews') },
    { kind: 'enquiry', label: ['new enquiry', 'new enquiries'], action: 'Reply to the contact form', count: enquiries.open, href: routes.section('enquiries') },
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
      <PreviewNotice>Numbers are made up so the screen can be checked. Nothing is connected yet.</PreviewNotice>
      <DashboardView
        summary={summarise(facts)}
        attention={attention}
        recentOrders={<OrderTable orders={orders.slice(0, 6)} caption="Latest orders" empty="No orders yet" />}
        links={{ orders: routes.section('orders'), reports: routes.section('reports'), products: routes.section('products') }}
      />
    </Page>
  );
}
