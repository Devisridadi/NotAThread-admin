import type { OrderStatus, OrderType, PaymentStatus } from '@nat/contracts/enums';
import type { OrderSource } from '@nat/contracts/orders';
import type { BadgeTone } from '@/shared/ui/status-badge';

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  placed: { label: 'Placed', tone: 'info' },
  confirmed: { label: 'Confirmed', tone: 'info' },
  in_production: { label: 'In production', tone: 'warning' },
  quality_check: { label: 'Quality check', tone: 'warning' },
  ready_for_delivery: { label: 'Ready for delivery', tone: 'warning' },
  out_for_delivery: { label: 'Out for delivery', tone: 'info' },
  delivered: { label: 'Delivered', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  unpaid: { label: 'Unpaid', tone: 'warning' },
  partially_paid: { label: 'Part paid', tone: 'info' },
  paid: { label: 'Paid', tone: 'success' },
  partially_refunded: { label: 'Part refunded', tone: 'neutral' },
  refunded: { label: 'Refunded', tone: 'neutral' },
};

export const ORDER_SOURCE: Record<OrderSource, string> = {
  website: 'Website',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  phone: 'Phone',
  in_person: 'In person',
};

export const ORDER_TYPE: Record<OrderType, string> = {
  regular: 'Shop order',
  custom: 'Custom order',
};

/*
 * Moves the admin may make in the normal flow. The server is the real check; this only decides which
 * choices to offer. Going back one step (for example after a failed quality check) is allowed.
 */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  placed: ['confirmed'],
  confirmed: ['in_production', 'ready_for_delivery'],
  in_production: ['quality_check'],
  quality_check: ['ready_for_delivery', 'in_production'],
  ready_for_delivery: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered', 'ready_for_delivery'],
  delivered: [],
  cancelled: [],
};

/** The customer may cancel only before production starts (ARCHITECTURE.md D15). */
export const CUSTOMER_CAN_CANCEL: OrderStatus[] = ['placed', 'confirmed'];

export const DELIVERY_METHOD = {
  own: 'Our own delivery',
  courier: 'Courier',
  pickup: 'Customer pick-up',
} as const;

/** What the admin does next, shown in the list and on the order page. */
export const NEXT_STEP: Record<OrderStatus, string | null> = {
  placed: 'Confirm the order',
  confirmed: 'Start making it',
  in_production: 'Send it to quality check',
  quality_check: 'Mark it ready',
  ready_for_delivery: 'Send it out',
  out_for_delivery: 'Mark it delivered',
  delivered: null,
  cancelled: null,
};

/** The order's path, used for the progress tracker. Cancelled sits outside it. */
export const ORDER_FLOW: OrderStatus[] = [
  'placed',
  'confirmed',
  'in_production',
  'quality_check',
  'ready_for_delivery',
  'out_for_delivery',
  'delivered',
];

export type OrderStage = 'confirm' | 'making' | 'delivery' | 'done' | 'cancelled';

export const STAGES: Record<OrderStage, { label: string; hint: string; statuses: OrderStatus[] }> = {
  confirm: { label: 'New', hint: 'Not started yet', statuses: ['placed', 'confirmed'] },
  making: { label: 'Being made', hint: 'In production or checking', statuses: ['in_production', 'quality_check'] },
  delivery: { label: 'Delivery', hint: 'Ready or on the way', statuses: ['ready_for_delivery', 'out_for_delivery'] },
  done: { label: 'Delivered', hint: 'Finished', statuses: ['delivered'] },
  cancelled: { label: 'Cancelled', hint: 'Not going ahead', statuses: ['cancelled'] },
};
