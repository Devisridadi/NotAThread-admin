import type { IsoDateTime, Paise } from '@nat/contracts/entities';
import type { OrderStatus, OrderType, PaymentMethod } from '@nat/contracts/enums';

/*
 * SAMPLE DATA, generated from a fixed seed so every load shows the same numbers. Replace with
 * GET /admin/reports/* once the API exists; the server reads the rpt_* SQL views (ARCHITECTURE.md 0.11).
 * These admin-only shapes are not in @nat/contracts yet; add them there before the endpoints are built.
 */

export interface SaleFact {
  ref: string;
  placedAt: IsoDateTime;
  type: OrderType;
  status: OrderStatus;
  totalPaise: Paise;
  paidPaise: Paise;
  refundedPaise: Paise;
  method: PaymentMethod | null;
  lines: { product: string; quantity: number; revenuePaise: Paise }[];
}

export interface AuditEntry {
  id: string;
  at: IsoDateTime;
  actor: string;
  action: string;
  target: string;
  reason: string | null;
  ip: string;
}

const CATALOGUE: [string, number][] = [
  ['Biscuit Rug', 8999],
  ['Couple Monogram Piece', 7499],
  ['Panda Spectacle Holder', 3499],
  ['Tufted Coaster Set', 1299],
  ['Game Controller Mats', 1899],
  ['Bow Mirror Frame', 4999],
];

const CUSTOM_PIECES: [string, number][] = [
  ['Custom pet portrait', 11000],
  ['Custom jersey frame', 6800],
  ['Bulk keychains (wedding)', 34800],
];

const METHODS: PaymentMethod[] = ['cash', 'upi_offline', 'upi_offline', 'bank_transfer'];

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 1_103_515_245 + 12_345) % 2_147_483_648;
    return value / 2_147_483_648;
  };
}

function buildFacts(): SaleFact[] {
  const random = seeded(20261129);
  const facts: SaleFact[] = [];
  // Orders per month from June to November 2026.
  const months: [number, number][] = [[6, 6], [7, 8], [8, 11], [9, 13], [10, 18], [11, 22]];
  let serial = 1;
  for (const [month, count] of months) {
    for (let i = 0; i < count; i += 1) {
      const day = 1 + Math.floor(random() * (month === 11 ? 28 : 28));
      const custom = random() < 0.15;
      const pick = custom
        ? (CUSTOM_PIECES[Math.floor(random() * CUSTOM_PIECES.length)] as [string, number])
        : (CATALOGUE[Math.floor(random() * CATALOGUE.length)] as [string, number]);
      const quantity = custom ? 1 : 1 + Math.floor(random() * (pick[1] < 2000 ? 3 : 1.3));
      const revenue = pick[1] * 100 * quantity;
      const total = revenue + (random() < 0.7 ? 15000 : 25000);
      const recent = month === 11 && day > 20;
      const roll = random();
      const status: OrderStatus =
        roll < 0.06 ? 'cancelled' : recent ? (['placed', 'confirmed', 'in_production', 'ready_for_delivery'] as const)[Math.floor(random() * 4)] ?? 'placed' : 'delivered';
      const paid = status === 'cancelled' ? 0 : status === 'delivered' ? total : custom ? Math.round(total / 2) : 0;
      const refunded = status === 'delivered' && random() < 0.05 ? 50000 : 0;
      facts.push({
        ref: `SMP-${String(month).padStart(2, '0')}-${String(serial).padStart(3, '0')}`,
        placedAt: new Date(Date.UTC(2026, month - 1, day, 6 + Math.floor(random() * 10))).toISOString(),
        type: custom ? 'custom' : 'regular',
        status,
        totalPaise: total,
        paidPaise: paid,
        refundedPaise: refunded,
        method: paid > 0 ? (METHODS[Math.floor(random() * METHODS.length)] ?? 'cash') : null,
        lines: [{ product: pick[0], quantity, revenuePaise: revenue }],
      });
      serial += 1;
    }
  }
  return facts;
}

const FACTS = buildFacts();

const AUDIT: AuditEntry[] = [
  { id: 'au-12', at: '2026-11-29T05:20:00Z', actor: 'Admin', action: 'auth.login', target: 'Admin account', reason: null, ip: '203.0.113.10' },
  { id: 'au-11', at: '2026-11-28T18:00:00Z', actor: 'Admin', action: 'content.publish', target: 'Landing page', reason: null, ip: '203.0.113.10' },
  { id: 'au-10', at: '2026-11-28T10:05:00Z', actor: 'Admin', action: 'order.status_change', target: 'NAT-2611-0011 placed → confirmed', reason: null, ip: '203.0.113.10' },
  { id: 'au-9', at: '2026-11-26T11:00:00Z', actor: 'Admin', action: 'stock.adjust', target: 'NAT-TUFTED-COA-3 +8', reason: 'New batch finished', ip: '203.0.113.10' },
  { id: 'au-8', at: '2026-11-25T13:00:00Z', actor: 'Admin', action: 'payment.record', target: 'NAT-2611-0010 advance ₹3,000', reason: null, ip: '203.0.113.10' },
  { id: 'au-7', at: '2026-11-23T09:00:00Z', actor: 'Admin', action: 'quotation.send', target: 'CR-2611-0004 version 1', reason: null, ip: '203.0.113.10' },
  { id: 'au-6', at: '2026-11-21T09:30:00Z', actor: 'Admin', action: 'order.delivery_charge', target: 'NAT-2611-0009 ₹250 → ₹150', reason: 'Customer is in the city limits; charged the wrong area.', ip: '203.0.113.10' },
  { id: 'au-5', at: '2026-11-20T16:00:00Z', actor: 'Admin', action: 'stock.adjust', target: 'NAT-TUFTED-COA-2 −1', reason: 'Colour ran during washing test', ip: '203.0.113.10' },
  { id: 'au-4', at: '2026-11-18T10:00:00Z', actor: 'Admin', action: 'quotation.send', target: 'CR-2611-0003 version 2 (replaces 1)', reason: null, ip: '203.0.113.10' },
  { id: 'au-3', at: '2026-11-16T10:30:00Z', actor: 'Admin', action: 'review.hide', target: 'Review rev-7', reason: 'Contains a phone number', ip: '203.0.113.10' },
  { id: 'au-2', at: '2026-11-04T11:00:00Z', actor: 'Admin', action: 'auth.login_failed', target: 'Admin account', reason: null, ip: '198.51.100.24' },
  { id: 'au-1', at: '2026-10-22T09:00:00Z', actor: 'Admin', action: 'refund.record', target: 'NAT-2610-0002 ₹500 paid back', reason: 'Loose thread on one mat, agreed partial refund.', ip: '203.0.113.10' },
];

export async function getSaleFacts(): Promise<SaleFact[]> {
  return FACTS;
}

export async function getAuditLog(): Promise<AuditEntry[]> {
  return AUDIT;
}
