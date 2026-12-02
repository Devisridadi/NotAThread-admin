import type { PaymentLedger } from '@nat/contracts/payments';
import Link from 'next/link';
import { OrderWorkspace, type AdminOrder } from '@/modules/orders';
import { PaymentPanel } from '@/modules/payments';
import { routes } from '@/shared/lib/routes';

interface OrderScreenProps {
  order: AdminOrder;
  ledger: PaymentLedger;
  customOrderRef: string | null;
}

/** Joins the order workspace and the payments panel. Saving a change refreshes the page, so both show the same total. */
export function OrderScreen({ order, ledger, customOrderRef }: OrderScreenProps) {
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
      payments={<PaymentPanel ledger={ledger} orderType={order.type} />}
    />
  );
}
