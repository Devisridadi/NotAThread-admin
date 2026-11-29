'use client';

import type { Payment } from '@nat/contracts/entities';
import Link from 'next/link';
import { useState } from 'react';
import { OrderWorkspace, type AdminOrder } from '@/modules/orders';
import { PaymentPanel, type RefundRecord } from '@/modules/payments';
import { routes } from '@/shared/lib/routes';

interface OrderScreenProps {
  order: AdminOrder;
  payments: Payment[];
  refunds: RefundRecord[];
  customOrderRef: string | null;
}

/** Joins the order workspace and the payments panel so a changed delivery charge updates the balance. */
export function OrderScreen({ order, payments, refunds, customOrderRef }: OrderScreenProps) {
  const [total, setTotal] = useState(order.pricing.totalPaise);
  return (
    <OrderWorkspace
      order={order}
      onTotalChange={setTotal}
      requestLink={
        customOrderRef ? (
          <Link href={routes.customOrder(customOrderRef)} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">
            From request {customOrderRef}
          </Link>
        ) : null
      }
      payments={
        <PaymentPanel
          orderRef={order.ref}
          orderType={order.type}
          totalPaise={total}
          initialPayments={payments}
          initialRefunds={refunds}
        />
      }
    />
  );
}
