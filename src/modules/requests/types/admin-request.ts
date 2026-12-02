import type { CustomOrderStatus, QuotationStatus } from '@nat/contracts/enums';
import type { AdminRequest } from '@nat/contracts/requests';
import { daysBetween, plural } from '@/shared/lib/format';
import type { BadgeTone } from '@/shared/ui/status-badge';

/** The admin's request shapes live in the shared contracts (backend/src/contracts/requests.ts). */
export type { AdminRequest, AdminRequestMessage, RequestCustomer, RequestEvent } from '@nat/contracts/requests';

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

export type RequestStage = 'todo' | 'waiting' | 'won' | 'closed';

export const REQUEST_STAGES: Record<RequestStage, { label: string; hint: string; statuses: CustomOrderStatus[] }> = {
  todo: { label: 'Needs a reply', hint: 'New or being reviewed', statuses: ['submitted', 'under_review'] },
  waiting: { label: 'Waiting', hint: 'Customer has the quotation', statuses: ['quoted'] },
  won: { label: 'Accepted', hint: 'Going ahead', statuses: ['accepted'] },
  closed: { label: 'Closed', hint: 'Rejected, expired or withdrawn', statuses: ['rejected', 'expired', 'withdrawn'] },
};

/** What the admin should do next with a request in this state. */
export function nextStep(status: CustomOrderStatus, orderRef: string | null): string {
  switch (status) {
    case 'submitted':
      return 'Review it';
    case 'under_review':
      return 'Send a quotation';
    case 'quoted':
      return 'Wait for the customer';
    case 'accepted':
      return orderRef ? `Follow order ${orderRef}` : 'Nothing';
    case 'rejected':
    case 'expired':
      return 'Send a new price, or leave closed';
    case 'withdrawn':
      return 'Nothing, it is closed';
  }
}

/** What the latest quotation asks the customer to pay, or null before the first quotation. */
export function quotedPaise(request: AdminRequest): number | null {
  const latest = request.latestQuotation;
  return latest ? latest.amountPaise - latest.discountPaise : null;
}

/** "In 25 days" for an open request with a date. `soon` marks two weeks or less. */
export function neededByText(
  request: { neededByDate: string | null; status: CustomOrderStatus },
  today: string,
): { text: string; soon: boolean } | null {
  if (!request.neededByDate || REQUEST_STAGES.closed.statuses.includes(request.status)) return null;
  const days = daysBetween(today, request.neededByDate);
  if (days < 0) return { text: `${plural(-days, 'day')} ago`, soon: true };
  if (days === 0) return { text: 'Today', soon: true };
  return { text: `In ${plural(days, 'day')}`, soon: days <= 14 };
}
