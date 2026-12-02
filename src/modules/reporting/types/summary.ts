/** Words and small sums the report screens use. The figures themselves come from the server. */
import type { PaymentMethod } from '@nat/contracts/enums';
import type { ReportSummary } from '@nat/contracts/reporting';

export type { MonthTotal } from '@nat/contracts/reporting';

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: 'Cash',
  upi_offline: 'UPI',
  bank_transfer: 'Bank transfer',
  other: 'Other',
};

/** The stages an order passes through, as the dashboard counts them. */
export function stagesOf({ byStatus, orders }: ReportSummary) {
  return {
    pending: byStatus.placed + byStatus.confirmed,
    making: byStatus.in_production + byStatus.quality_check,
    delivering: byStatus.ready_for_delivery + byStatus.out_for_delivery,
    completed: byStatus.delivered,
    cancelled: byStatus.cancelled,
    kept: orders - byStatus.cancelled,
  };
}

/** The month before `key` (YYYY-MM). */
export function monthBefore(key: string): string {
  const [year = 2026, month = 1] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
}
