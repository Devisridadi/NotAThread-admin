import type { PaymentMethod } from '@nat/contracts/enums';
import type { SaleFact } from '../services/reporting.service';

export interface MonthTotal {
  key: string; // YYYY-MM
  label: string;
  orders: number;
  salesPaise: number;
}

export interface Summary {
  orders: number;
  salesPaise: number;
  pending: number;
  inProduction: number;
  making: number;
  delivering: number;
  completed: number;
  cancelled: number;
  collectedPaise: number;
  outstandingPaise: number;
  refundedPaise: number;
  byMethod: { method: PaymentMethod; paise: number }[];
  bestSellers: { product: string; quantity: number; revenuePaise: number }[];
  months: MonthTotal[];
}

const MONTH = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
const monthKey = (iso: string) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(iso));

/** Totals for a set of orders. Sales count every order that was not cancelled, paid or not. */
export function summarise(facts: SaleFact[]): Summary {
  const kept = facts.filter((fact) => fact.status !== 'cancelled');
  const methods = new Map<PaymentMethod, number>();
  const products = new Map<string, { quantity: number; revenuePaise: number }>();
  const months = new Map<string, MonthTotal>();

  for (const fact of kept) {
    if (fact.method) methods.set(fact.method, (methods.get(fact.method) ?? 0) + fact.paidPaise);
    for (const line of fact.lines) {
      const entry = products.get(line.product) ?? { quantity: 0, revenuePaise: 0 };
      entry.quantity += line.quantity;
      entry.revenuePaise += line.revenuePaise;
      products.set(line.product, entry);
    }
    const key = monthKey(fact.placedAt);
    const month = months.get(key) ?? { key, label: MONTH.format(new Date(fact.placedAt)), orders: 0, salesPaise: 0 };
    month.orders += 1;
    month.salesPaise += fact.totalPaise;
    months.set(key, month);
  }

  return {
    orders: facts.length,
    salesPaise: kept.reduce((sum, fact) => sum + fact.totalPaise, 0),
    pending: facts.filter((fact) => fact.status === 'placed' || fact.status === 'confirmed').length,
    inProduction: facts.filter((fact) => ['in_production', 'quality_check', 'ready_for_delivery', 'out_for_delivery'].includes(fact.status)).length,
    making: facts.filter((fact) => fact.status === 'in_production' || fact.status === 'quality_check').length,
    delivering: facts.filter((fact) => fact.status === 'ready_for_delivery' || fact.status === 'out_for_delivery').length,
    completed: facts.filter((fact) => fact.status === 'delivered').length,
    cancelled: facts.filter((fact) => fact.status === 'cancelled').length,
    collectedPaise: kept.reduce((sum, fact) => sum + fact.paidPaise, 0),
    outstandingPaise: kept.reduce((sum, fact) => sum + Math.max(fact.totalPaise - fact.paidPaise, 0), 0),
    refundedPaise: kept.reduce((sum, fact) => sum + fact.refundedPaise, 0),
    byMethod: [...methods.entries()].map(([method, paise]) => ({ method, paise })).sort((a, b) => b.paise - a.paise),
    bestSellers: [...products.entries()]
      .map(([product, entry]) => ({ product, ...entry }))
      .sort((a, b) => b.revenuePaise - a.revenuePaise),
    months: [...months.values()].sort((a, b) => a.key.localeCompare(b.key)),
  };
}

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: 'Cash',
  upi_offline: 'UPI',
  bank_transfer: 'Bank transfer',
  other: 'Other',
};
