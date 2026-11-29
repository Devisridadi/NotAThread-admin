import Link from 'next/link';
import { formatDate, formatInr } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { EmptyState } from '@/shared/ui/empty-state';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Table, Td, Th } from '@/shared/ui/table';
import type { AdminOrder } from '../types/admin-order';
import { ORDER_STATUS, PAYMENT_STATUS } from '../types/labels';

/** A compact order table, used on a customer's page and on the delivery screen. */
export function OrderTable({ orders, caption, empty }: { orders: AdminOrder[]; caption: string; empty: string }) {
  if (orders.length === 0) return <EmptyState title={empty} />;
  return (
    <Table caption={caption} minWidth="36rem">
      <thead>
        <tr>
          <Th>Order</Th>
          <Th>Placed</Th>
          <Th className="text-right">Total</Th>
          <Th>Status</Th>
          <Th>Payment</Th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id}>
            <Td>
              <Link href={routes.order(order.ref)} className="font-semibold text-brand hover:underline">
                {order.ref}
              </Link>
              <p className="text-xs text-text-muted">
                {order.customer.name} · {order.shippingAddress.city}
              </p>
            </Td>
            <Td>{formatDate(order.placedAt)}</Td>
            <Td className="text-right tabular-nums">{formatInr(order.pricing.totalPaise)}</Td>
            <Td>
              <StatusBadge tone={ORDER_STATUS[order.status].tone}>{ORDER_STATUS[order.status].label}</StatusBadge>
            </Td>
            <Td>
              <StatusBadge tone={PAYMENT_STATUS[order.paymentStatus].tone}>
                {PAYMENT_STATUS[order.paymentStatus].label}
              </StatusBadge>
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
