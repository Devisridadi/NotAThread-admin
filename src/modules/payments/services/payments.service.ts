import type { IsoDateTime, Paise, Payment, Uuid } from '@nat/contracts/entities';
import type { RefundStatus } from '@nat/contracts/enums';

/*
 * SAMPLE DATA. Replace with GET /admin/orders/:id/payments and /refunds once the API exists.
 * The server works out paid, balance and payment status from these records (PRD 6.8).
 */

/** Admin-only shape, not in @nat/contracts yet. Add it there before the refund endpoints are built. */
export interface RefundRecord {
  id: Uuid;
  orderId: Uuid;
  amountPaise: Paise;
  status: RefundStatus;
  reason: string;
  createdAt: IsoDateTime;
}

function payment(orderRef: string, n: number, seed: Omit<Payment, 'id' | 'orderId' | 'status'>): Payment {
  return { id: `pay-${orderRef}-${n}`, orderId: `order-${orderRef}`, status: 'recorded', ...seed };
}

const PAYMENTS: Payment[] = [
  payment('NAT-2611-0010', 1, { kind: 'advance', method: 'upi_offline', amountPaise: 300000, reference: 'UPI sample 0001', receivedAt: '2026-11-25T13:00:00Z' }),
  payment('NAT-2611-0009', 1, { kind: 'advance', method: 'cash', amountPaise: 250000, reference: null, receivedAt: '2026-11-21T06:30:00Z' }),
  payment('NAT-2611-0006', 1, { kind: 'cod_collection', method: 'cash', amountPaise: 364900, reference: null, receivedAt: '2026-11-15T11:00:00Z' }),
  payment('NAT-2611-0005', 1, { kind: 'advance', method: 'bank_transfer', amountPaise: 600000, reference: 'Sample NEFT 0002', receivedAt: '2026-11-01T12:30:00Z' }),
  payment('NAT-2611-0005', 2, { kind: 'balance', method: 'upi_offline', amountPaise: 714900, reference: 'UPI sample 0003', receivedAt: '2026-11-10T09:15:00Z' }),
  payment('NAT-2610-0003', 1, { kind: 'cod_collection', method: 'cash', amountPaise: 764900, reference: null, receivedAt: '2026-10-28T10:00:00Z' }),
  payment('NAT-2610-0002', 1, { kind: 'cod_collection', method: 'upi_offline', amountPaise: 404800, reference: 'UPI sample 0004', receivedAt: '2026-10-19T08:00:00Z' }),
  payment('NAT-2610-0001', 1, { kind: 'advance', method: 'upi_offline', amountPaise: 500000, reference: 'UPI sample 0005', receivedAt: '2026-11-01T07:00:00Z' }),
];

const REFUNDS: RefundRecord[] = [
  {
    id: 'ref-NAT-2610-0002-1',
    orderId: 'order-NAT-2610-0002',
    amountPaise: 50000,
    status: 'processed',
    reason: 'Loose thread on one mat, agreed partial refund.',
    createdAt: '2026-10-22T09:00:00Z',
  },
];

export async function getPaymentsForOrder(orderId: Uuid): Promise<{ payments: Payment[]; refunds: RefundRecord[] }> {
  return {
    payments: PAYMENTS.filter((item) => item.orderId === orderId),
    refunds: REFUNDS.filter((item) => item.orderId === orderId),
  };
}
