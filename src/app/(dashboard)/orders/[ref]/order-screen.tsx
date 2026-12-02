import type { Payment } from '@nat/contracts/entities';
import Link from 'next/link';
import { OrderWorkspace, type AdminOrder } from '@/modules/orders';
import { PaymentPanel, type RefundRecord } from '@/modules/payments';
import { formatInr } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { Panel } from '@/shared/ui/panel';

interface OrderScreenProps {
  order: AdminOrder;
  payments: Payment[];
  refunds: RefundRecord[];
  customOrderRef: string | null;
}

/** Joins the order workspace and the payments panel. Saving a change refreshes the page, so both show the same total. */
export function OrderScreen({ order, payments, refunds, customOrderRef }: OrderScreenProps) {
  const total = order.pricing.totalPaise;
  return (
    <OrderWorkspace
      order={order}
      requestLink={
        customOrderRef ? (
          <Link href={routes.customOrder(customOrderRef)} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">
            From request {customOrderRef}
          </Link>
        ) : null
      }
      payments={
        order.type === 'regular' ? (
          // Payments and refunds are built with task 14. Until then a real order shows no invented ones.
          <Panel title="Payments" description="Cash on delivery">
            <p className="text-sm">
              Nothing is recorded yet. Recording the cash collected on delivery, and refunds, is not available yet.
            </p>
            <p className="mt-2 text-sm text-text-muted">The customer pays {formatInr(total)} in cash when the order arrives.</p>
          </Panel>
        ) : (
          <PaymentPanel
            orderRef={order.ref}
            orderType={order.type}
            totalPaise={total}
            initialPayments={payments}
            initialRefunds={refunds}
          />
        )
      }
    />
  );
}
