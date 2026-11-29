import type { IsoDateTime } from '@nat/contracts/entities';

/*
 * SAMPLE DATA. Replace with GET /admin/email-log once the API exists. The log keeps the template,
 * outcome and a masked address only, never the email body (PRD 5.16, 8.5).
 */

export interface EmailLogEntry {
  id: string;
  at: IsoDateTime;
  template: string;
  /** Masked, for example a•••@example.com. */
  to: string;
  subject: string;
  status: 'queued' | 'sent' | 'failed' | 'bounced';
  attempts: number;
  error: string | null;
  relatedRef: string | null;
}

const LOG: EmailLogEntry[] = [
  { id: 'em-9', at: '2026-11-29T05:11:00Z', template: 'admin_new_order', to: 'adm•••@example.com', subject: 'New order NAT-2611-0012', status: 'failed', attempts: 3, error: 'SMTP login failed (535). Check the email account settings on the server.', relatedRef: 'NAT-2611-0012' },
  { id: 'em-8', at: '2026-11-29T05:10:30Z', template: 'order_placed', to: 'mee•••@example.com', subject: 'We have your order NAT-2611-0012', status: 'sent', attempts: 1, error: null, relatedRef: 'NAT-2611-0012' },
  { id: 'em-7', at: '2026-11-28T16:41:00Z', template: 'admin_contact', to: 'adm•••@example.com', subject: 'New enquiry: delivery outside the area', status: 'sent', attempts: 1, error: null, relatedRef: null },
  { id: 'em-6', at: '2026-11-28T14:21:00Z', template: 'request_received', to: 'kir•••@example.com', subject: 'Request CR-2611-0006 received', status: 'sent', attempts: 1, error: null, relatedRef: 'CR-2611-0006' },
  { id: 'em-5', at: '2026-11-28T09:41:00Z', template: 'order_confirmed', to: 'rah•••@example.com', subject: 'Order NAT-2611-0011 confirmed', status: 'queued', attempts: 0, error: null, relatedRef: 'NAT-2611-0011' },
  { id: 'em-4', at: '2026-11-26T12:00:00Z', template: 'order_status', to: 'aar•••@example.com', subject: 'Your Biscuit Rug is being made', status: 'sent', attempts: 1, error: null, relatedRef: 'NAT-2611-0010' },
  { id: 'em-3', at: '2026-11-23T09:01:00Z', template: 'quotation_sent', to: 'aar•••@example.com', subject: 'Your quotation for CR-2611-0004', status: 'sent', attempts: 1, error: null, relatedRef: 'CR-2611-0004' },
  { id: 'em-2', at: '2026-11-18T10:01:00Z', template: 'quotation_sent', to: 'lak•••@example.com', subject: 'Updated quotation for CR-2611-0003', status: 'bounced', attempts: 1, error: 'Mailbox full (552).', relatedRef: 'CR-2611-0003' },
  { id: 'em-1', at: '2026-11-15T11:01:00Z', template: 'order_delivered', to: 'vik•••@example.com', subject: 'Delivered: order NAT-2611-0006', status: 'sent', attempts: 1, error: null, relatedRef: 'NAT-2611-0006' },
];

export async function getEmailLog(): Promise<EmailLogEntry[]> {
  return LOG;
}

export async function getEmailProblems(): Promise<{ failed: number }> {
  return { failed: LOG.filter((item) => item.status === 'failed' || item.status === 'bounced').length };
}
