import Link from 'next/link';
import { formatDate, formatInr } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { EmptyState } from '@/shared/ui/empty-state';
import { ProductPicture } from '@/shared/ui/product-picture';
import { Records } from '@/shared/ui/records';
import { StatusBadge } from '@/shared/ui/status-badge';
import type { AdminOrder } from '../types/admin-order';
import { NEXT_STEP, ORDER_STATUS, PAYMENT_STATUS } from '../types/labels';

/** A compact order list, used on a customer's page and on the delivery screen. */
export function OrderTable({ orders, caption, empty }: { orders: AdminOrder[]; caption: string; empty: string }) {
  if (orders.length === 0) return <EmptyState title={empty} />;
  return (
    <Records
      caption={caption}
      rows={orders}
      rowKey={(order) => order.id}
      minWidth="36rem"
      columns={[
        {
          header: 'Order',
          cell: (order) => (
            <div className="flex items-center gap-3">
              <ProductPicture id={order.items[0]?.productId} name={order.items[0]?.nameSnapshot ?? order.ref} />
              <div className="min-w-0">
                <Link href={routes.order(order.ref)} className="font-semibold text-brand hover:underline">
                  {order.ref}
                </Link>
                <p className="text-xs text-text-muted">
                  {order.customer.name} · {order.shippingAddress.city}
                </p>
              </div>
            </div>
          ),
        },
        { header: 'Placed', cell: (order) => formatDate(order.placedAt) },
        {
          header: 'Total',
          align: 'right',
          cell: (order) => (
            <>
              {formatInr(order.pricing.totalPaise)}
              {order.deliveryPending && order.status !== 'cancelled' && <p className="mt-1 text-xs font-semibold text-warning">Add delivery charge</p>}
            </>
          ),
        },
        {
          header: 'Status',
          cell: (order) => (
            <>
              <StatusBadge tone={ORDER_STATUS[order.status].tone}>{ORDER_STATUS[order.status].label}</StatusBadge>
              {NEXT_STEP[order.status] && <p className="mt-1 text-xs text-text-muted">Next: {NEXT_STEP[order.status]}</p>}
            </>
          ),
        },
        {
          header: 'Payment',
          cell: (order) => (
            <StatusBadge tone={PAYMENT_STATUS[order.paymentStatus].tone}>{PAYMENT_STATUS[order.paymentStatus].label}</StatusBadge>
          ),
        },
      ]}
    />
  );
}
