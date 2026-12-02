import type { OrderItem, Paise, PriceBreakdown, Uuid } from '@nat/contracts/entities';
import type { OrderStatus, OrderType, PaymentStatus } from '@nat/contracts/enums';
import { shopPaths } from '@nat/contracts/paths';
import { readAsAdmin, readOptionalAsAdmin } from '@/shared/lib/admin-server';
import type { AdminOrder, DeliveryDetails, OrderCustomer, StatusChange } from '../types/admin-order';
import { CUSTOMER_CAN_CANCEL } from '../types/labels';

/*
 * SAMPLE DATA. Customers, addresses and amounts are placeholders (phone numbers are not real).
 * Replace the bodies with GET /admin/orders and GET /admin/orders/:ref once the API exists.
 * The server alone decides totals, charges and which status changes are allowed.
 */

const CUSTOMERS: Record<string, OrderCustomer> = {
  'cus-01': { id: 'cus-01', name: 'Aarav Sharma', email: 'aarav.sample@example.com', phoneE164: '+919000000001' },
  'cus-02': { id: 'cus-02', name: 'Meera Rao', email: 'meera.sample@example.com', phoneE164: '+919000000002' },
  'cus-03': { id: 'cus-03', name: 'Kiran Varma', email: 'kiran.sample@example.com', phoneE164: '+919000000003' },
  'cus-04': { id: 'cus-04', name: 'Divya Reddy', email: 'divya.sample@example.com', phoneE164: '+919000000004' },
  'cus-05': { id: 'cus-05', name: 'Rahul Naidu', email: 'rahul.sample@example.com', phoneE164: '+919000000005' },
  'cus-06': { id: 'cus-06', name: 'Sneha Patnaik', email: 'sneha.sample@example.com', phoneE164: '+919000000006' },
  'cus-07': { id: 'cus-07', name: 'Vikram Raju', email: 'vikram.sample@example.com', phoneE164: '+919000000007' },
  'cus-08': { id: 'cus-08', name: 'Lakshmi Prasad', email: 'lakshmi.sample@example.com', phoneE164: '+919000000008' },
};

const CITY: Record<string, { city: string; pinCode: string; chargePaise: Paise }> = {
  vsp: { city: 'Visakhapatnam', pinCode: '530017', chargePaise: 15000 },
  akp: { city: 'Anakapalli', pinCode: '531001', chargePaise: 25000 },
};

function item(slug: string, name: string, variant: string | null, priceRupees: number, quantity = 1): OrderItem {
  return {
    id: `item-${slug}-${variant ?? 'one'}`,
    productId: `prd-${slug}`,
    variantId: `var-${slug}-1`,
    nameSnapshot: name,
    variantSnapshot: variant,
    unitPricePaise: priceRupees * 100,
    quantity,
    lineTotalPaise: priceRupees * 100 * quantity,
    customisation: null,
  };
}

const FLOW: OrderStatus[] = [
  'placed',
  'confirmed',
  'in_production',
  'quality_check',
  'ready_for_delivery',
  'out_for_delivery',
  'delivered',
];

/** Status history up to the current status, one day apart, for the sample. */
function history(ref: string, status: OrderStatus, placedAt: string, skipProduction: boolean): StatusChange[] {
  const steps = FLOW.filter((step) => !(skipProduction && (step === 'in_production' || step === 'quality_check')));
  const end = status === 'cancelled' ? 1 : steps.indexOf(status) + 1;
  const changes: StatusChange[] = steps.slice(0, end).map((to, index) => ({
    id: `${ref}-h${index}`,
    at: new Date(Date.parse(placedAt) + index * 86_400_000).toISOString(),
    from: index === 0 ? null : (steps[index - 1] ?? null),
    to,
    note: null,
    by: index === 0 ? 'customer' : 'admin',
  }));
  if (status === 'cancelled') {
    changes.push({
      id: `${ref}-hc`,
      at: new Date(Date.parse(placedAt) + 3_600_000).toISOString(),
      from: 'placed',
      to: 'cancelled',
      note: 'Customer cancelled before confirmation.',
      by: 'customer',
    });
  }
  return changes;
}

interface Seed {
  /** Only the delivery fields the sample sets. */
  ref: string;
  customer: keyof typeof CUSTOMERS;
  area: keyof typeof CITY;
  items: OrderItem[];
  status: OrderStatus;
  payment: PaymentStatus;
  paidPaise?: Paise;
  refundedPaise?: Paise;
  placedAt: string;
  type?: OrderType;
  customOrderId?: string;
  readyMade?: boolean;
  discountPaise?: Paise;
  coupon?: string;
  delivery?: Partial<DeliveryDetails>;
  notes?: string[];
}

function order(seed: Seed): AdminOrder {
  const customer = CUSTOMERS[seed.customer] as OrderCustomer;
  const area = CITY[seed.area] as (typeof CITY)[string];
  const subtotalPaise = seed.items.reduce((sum, line) => sum + line.lineTotalPaise, 0);
  const discountPaise = seed.discountPaise ?? 0;
  const pricing: PriceBreakdown = {
    subtotalPaise,
    discountPaise,
    deliveryChargePaise: area.chargePaise,
    taxPaise: 0,
    totalPaise: subtotalPaise - discountPaise + area.chargePaise,
    appliedPromotions: seed.coupon ? [{ promotionId: 'promo-welcome', code: seed.coupon, name: 'Sample offer', target: 'items' as const, discountPaise }] : [],
    deliveryRule: `Area charge, ${area.city}`,
  };
  const paidPaise = seed.payment === 'paid' || seed.payment === 'partially_refunded' ? pricing.totalPaise : (seed.paidPaise ?? 0);
  const refundedPaise = seed.refundedPaise ?? 0;
  const historyRows = history(seed.ref, seed.status, seed.placedAt, seed.readyMade ?? false);
  const at = (status: OrderStatus) => historyRows.find((row) => row.to === status)?.at ?? null;
  return {
    id: `order-${seed.ref}`,
    ref: seed.ref,
    type: seed.type ?? 'regular',
    userId: customer.id,
    status: seed.status,
    paymentStatus: seed.payment,
    items: seed.items,
    shippingAddress: {
      recipientName: customer.name,
      phoneE164: customer.phoneE164 ?? '',
      line1: 'Sample house 12, Sample street',
      line2: null,
      landmark: null,
      city: area.city,
      state: 'Andhra Pradesh',
      pinCode: area.pinCode,
    },
    pricing,
    paidPaise,
    balancePaise: Math.max(pricing.totalPaise - paidPaise, 0),
    refundedPaise,
    customOrderId: seed.customOrderId ?? null,
    quotationVersionId: seed.customOrderId ? `${seed.customOrderId}-q1` : null,
    placedAt: seed.placedAt,
    productionStartedAt: at('in_production'),
    deliveredAt: at('delivered'),
    cancelledAt: seed.status === 'cancelled' ? at('cancelled') : null,
    cancelReason: seed.status === 'cancelled' ? 'Customer changed their mind before confirmation.' : null,
    canCustomerCancel: CUSTOMER_CAN_CANCEL.includes(seed.status),
    customer,
    history: historyRows,
    notes: (seed.notes ?? []).map((body, index) => ({
      id: `${seed.ref}-n${index}`,
      at: new Date(Date.parse(seed.placedAt) + 7_200_000).toISOString(),
      body,
    })),
    allReadyMade: seed.readyMade ?? false,
    delivery: {
      method: 'own',
      carrierName: null,
      trackingRef: null,
      trackingUrl: null,
      expectedOn: null,
      deliveryNote: null,
      ...seed.delivery,
    },
    customerNote: null,
    appliedPromotions: pricing.appliedPromotions,
    couponCode: seed.coupon ?? null,
    deliveryRule: 'area_charge',
  };
}

const ORDERS: AdminOrder[] = [
  order({
    ref: 'NAT-2611-0012', customer: 'cus-02', area: 'vsp', status: 'placed', payment: 'unpaid', readyMade: true,
    placedAt: '2026-11-29T05:10:00Z', items: [item('panda-spectacle-holder', 'Panda Spectacle Holder', 'Black and white', 3499)],
  }),
  order({
    ref: 'NAT-2611-0011', customer: 'cus-05', area: 'akp', status: 'confirmed', payment: 'unpaid', readyMade: true,
    placedAt: '2026-11-28T09:40:00Z', items: [item('tufted-coaster-set', 'Tufted Coaster Set', 'Plum', 1299, 2)],
    notes: ['Customer asked for delivery after 5 pm.'],
  }),
  order({
    ref: 'NAT-2611-0010', customer: 'cus-01', area: 'vsp', status: 'in_production', payment: 'partially_paid', paidPaise: 300000,
    placedAt: '2026-11-25T12:00:00Z', items: [item('biscuit-rug', 'Biscuit Rug', '60 × 40 cm', 8999)],
    notes: ['Advance of ₹3,000 received by UPI.'],
  }),
  order({
    ref: 'NAT-2611-0009', customer: 'cus-04', area: 'vsp', status: 'quality_check', payment: 'partially_paid', paidPaise: 250000,
    placedAt: '2026-11-20T07:30:00Z', items: [item('couple-monogram-wedding-piece', 'Couple Monogram Piece', '45 cm round', 7499)],
    discountPaise: 50000, coupon: 'SAMPLE500',
  }),
  order({
    ref: 'NAT-2611-0008', customer: 'cus-06', area: 'vsp', status: 'ready_for_delivery', payment: 'unpaid', readyMade: true,
    placedAt: '2026-11-24T10:15:00Z',
    items: [item('game-controller-mats', 'Game Controller Mats', 'Grey', 1899), item('tufted-coaster-set', 'Tufted Coaster Set', 'Lavender', 1299)],
    delivery: { expectedOn: '2026-11-30' },
  }),
  order({
    ref: 'NAT-2611-0007', customer: 'cus-03', area: 'akp', status: 'out_for_delivery', payment: 'unpaid',
    placedAt: '2026-11-14T06:00:00Z', items: [item('bow-mirror-frame', 'Bow Mirror Frame', '30 cm', 4999)],
    delivery: { method: 'courier', carrierName: 'Sample courier', trackingRef: '000000', expectedOn: '2026-11-29' },
  }),
  order({
    ref: 'NAT-2611-0006', customer: 'cus-07', area: 'vsp', status: 'delivered', payment: 'paid', readyMade: true,
    placedAt: '2026-11-12T08:20:00Z', items: [item('panda-spectacle-holder', 'Panda Spectacle Holder', 'Black and white', 3499)],
  }),
  order({
    ref: 'NAT-2611-0005', customer: 'cus-08', area: 'vsp', status: 'delivered', payment: 'paid',
    placedAt: '2026-11-01T11:45:00Z', items: [item('biscuit-rug', 'Biscuit Rug', '90 × 60 cm', 12999)],
  }),
  order({
    ref: 'NAT-2611-0004', customer: 'cus-02', area: 'vsp', status: 'cancelled', payment: 'unpaid', readyMade: true,
    placedAt: '2026-11-03T13:05:00Z', items: [item('tufted-coaster-set', 'Tufted Coaster Set', 'Sand', 1299)],
  }),
  order({
    ref: 'NAT-2610-0003', customer: 'cus-01', area: 'vsp', status: 'delivered', payment: 'paid',
    placedAt: '2026-10-21T09:00:00Z', items: [item('couple-monogram-wedding-piece', 'Couple Monogram Piece', '45 cm round', 7499)],
  }),
  order({
    ref: 'NAT-2610-0002', customer: 'cus-05', area: 'akp', status: 'delivered', payment: 'partially_refunded', refundedPaise: 50000,
    readyMade: true, placedAt: '2026-10-14T15:30:00Z', items: [item('game-controller-mats', 'Game Controller Mats', 'Grey', 1899, 2)],
    notes: ['One mat had a loose thread. Partial refund agreed with the customer.'],
  }),
  order({
    ref: 'NAT-2610-0001', customer: 'cus-04', area: 'vsp', status: 'in_production', payment: 'partially_paid', paidPaise: 500000,
    type: 'custom', customOrderId: 'co-CR-2610-0001', placedAt: '2026-10-30T10:00:00Z',
    items: [item('golden-soul-pet-portrait', 'Custom pet portrait (from quotation)', 'Golden retriever, 50 cm', 11000)],
  }),
];

/*
 * Shop orders come from the API. The sample orders above are the ones made from accepted custom and bulk
 * quotations: they belong to the custom-order work (task 13) and are shown only through their own pages.
 */
const SAMPLE_CUSTOM = ORDERS.filter((item) => item.type === 'custom');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Shop orders, newest first (the latest 100, each complete, in one answer). */
export async function getOrders(): Promise<AdminOrder[]> {
  return (await readAsAdmin<AdminOrder[]>(`${shopPaths.admin.orders}?detail=full&pageSize=100`)).data;
}

export async function getOrder(ref: string): Promise<AdminOrder | null> {
  const real = await readOptionalAsAdmin<AdminOrder>(shopPaths.admin.order(ref));
  return real?.data ?? SAMPLE_CUSTOM.find((item) => item.ref === ref) ?? null;
}

export async function getOrdersForCustomer(customerId: Uuid): Promise<AdminOrder[]> {
  // The customer screens still list sample customers, which have no shop orders.
  if (!UUID.test(customerId)) return [];
  return (await readAsAdmin<AdminOrder[]>(`${shopPaths.admin.orders}?detail=full&pageSize=100&customer=${customerId}`)).data;
}

/** Orders waiting on the admin, for the delivery screen. */
export async function getDeliveryQueue(): Promise<AdminOrder[]> {
  const queue = await Promise.all(
    (['ready_for_delivery', 'out_for_delivery'] as const).map((status) =>
      readAsAdmin<AdminOrder[]>(`${shopPaths.admin.orders}?detail=full&status=${status}&pageSize=100`),
    ),
  );
  return queue.flatMap((answer) => answer.data);
}
