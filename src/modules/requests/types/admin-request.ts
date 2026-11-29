import type { CustomOrder, IsoDateTime, QuotationVersion } from '@nat/contracts/entities';
import type { CustomOrderStatus, QuotationStatus } from '@nat/contracts/enums';
import type { BadgeTone } from '@/shared/ui/status-badge';

/*
 * Admin-only shapes, not in @nat/contracts yet. Add them there (in backend) before the admin
 * request endpoints are built (ARCHITECTURE.md 0.12, rule 14).
 */

export interface RequestCustomer {
  id: string;
  name: string;
  email: string;
  phoneE164: string | null;
}

export interface RequestMessage {
  id: string;
  at: IsoDateTime;
  from: 'customer' | 'admin';
  body: string;
}

export interface RequestEvent {
  id: string;
  at: IsoDateTime;
  title: string;
  detail: string | null;
}

export interface AdminRequest extends CustomOrder {
  customer: RequestCustomer;
  collectionName: string | null;
  quotations: QuotationVersion[];
  messages: RequestMessage[];
  notes: { id: string; at: IsoDateTime; body: string }[];
  events: RequestEvent[];
  /** Order number once the accepted quotation became an order. */
  orderRef: string | null;
}

export const REQUEST_STATUS: Record<CustomOrderStatus, { label: string; tone: BadgeTone }> = {
  submitted: { label: 'New', tone: 'info' },
  under_review: { label: 'Reviewing', tone: 'warning' },
  quoted: { label: 'Quotation sent', tone: 'info' },
  accepted: { label: 'Accepted', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  expired: { label: 'Expired', tone: 'neutral' },
  withdrawn: { label: 'Withdrawn', tone: 'neutral' },
};

export const QUOTE_STATUS: Record<QuotationStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  sent: { label: 'Sent', tone: 'info' },
  accepted: { label: 'Accepted', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  expired: { label: 'Expired', tone: 'neutral' },
  superseded: { label: 'Replaced', tone: 'neutral' },
};

export const KIND_LABEL = { custom: 'Custom', bulk: 'Bulk' } as const;
