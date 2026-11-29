import type { IsoDateTime, Order } from '@nat/contracts/entities';
import type { OrderStatus } from '@nat/contracts/enums';

/*
 * Admin-only shapes. They are not in @nat/contracts yet: add them there (in backend) before the
 * admin order endpoints are built (ARCHITECTURE.md 0.12, rule 14).
 */

export interface OrderCustomer {
  id: string;
  name: string;
  email: string;
  phoneE164: string | null;
}

export interface StatusChange {
  id: string;
  at: IsoDateTime;
  from: OrderStatus | null;
  to: OrderStatus;
  note: string | null;
  by: 'admin' | 'customer' | 'system';
}

export interface InternalNote {
  id: string;
  at: IsoDateTime;
  body: string;
}

export interface DeliveryDetails {
  method: 'own' | 'courier' | 'pickup';
  trackingNote: string | null;
  expectedOn: string | null; // YYYY-MM-DD
  deliveryNote: string | null;
}

export interface AdminOrder extends Order {
  customer: OrderCustomer;
  history: StatusChange[];
  notes: InternalNote[];
  delivery: DeliveryDetails;
  /** True when every item comes from stock, so the making steps are skipped. */
  allReadyMade: boolean;
}
