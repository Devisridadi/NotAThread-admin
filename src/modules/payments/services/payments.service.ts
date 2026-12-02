/** Server components: the money record of an order. Entries are never deleted (PRD 5.14). */
import type { Uuid } from '@nat/contracts/entities';
import { shopPaths } from '@nat/contracts/paths';
import type { PaymentLedger } from '@nat/contracts/payments';
import { readAsAdmin } from '@/shared/lib/admin-server';

export async function getPaymentLedger(orderId: Uuid): Promise<PaymentLedger> {
  return (await readAsAdmin<PaymentLedger>(shopPaths.admin.orderPayments(orderId))).data;
}
