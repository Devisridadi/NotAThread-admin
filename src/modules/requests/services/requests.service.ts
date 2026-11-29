import type { QuotationVersion, Uuid } from '@nat/contracts/entities';
import type { CustomOrderStatus, QuotationStatus } from '@nat/contracts/enums';
import type { AdminRequest, RequestCustomer, RequestMessage } from '../types/admin-request';

/*
 * SAMPLE DATA. Customers and amounts are placeholders. Replace with GET /admin/custom-orders and
 * GET /admin/custom-orders/:ref once the API exists. Sent quotation versions never change (ARCHITECTURE.md D8).
 */

const CUSTOMERS: Record<string, RequestCustomer> = {
  'cus-01': { id: 'cus-01', name: 'Aarav Sharma', email: 'aarav.sample@example.com', phoneE164: '+919000000001' },
  'cus-02': { id: 'cus-02', name: 'Meera Rao', email: 'meera.sample@example.com', phoneE164: '+919000000002' },
  'cus-03': { id: 'cus-03', name: 'Kiran Varma', email: 'kiran.sample@example.com', phoneE164: '+919000000003' },
  'cus-04': { id: 'cus-04', name: 'Divya Reddy', email: 'divya.sample@example.com', phoneE164: '+919000000004' },
  'cus-06': { id: 'cus-06', name: 'Sneha Patnaik', email: 'sneha.sample@example.com', phoneE164: '+919000000006' },
  'cus-07': { id: 'cus-07', name: 'Vikram Raju', email: 'vikram.sample@example.com', phoneE164: '+919000000007' },
  'cus-08': { id: 'cus-08', name: 'Lakshmi Prasad', email: 'lakshmi.sample@example.com', phoneE164: '+919000000008' },
};

const COLLECTIONS: Record<string, string> = {
  'col-wedding': 'Wedding',
  'col-custom-frames': 'Custom Frames',
  'col-pet-portraits': 'Custom Pet Portraits',
  'col-mini-crafts': 'Mini Crafts',
  'col-custom-rugs': 'Custom Rugs',
};

const hours = (iso: string, h: number) => new Date(Date.parse(iso) + h * 3_600_000).toISOString();

function quote(
  ref: string,
  version: number,
  status: QuotationStatus,
  rupees: number,
  description: string,
  sentAt: string | null,
  extra: Partial<QuotationVersion> = {},
): QuotationVersion {
  return {
    id: `co-${ref}-q${version}`,
    customOrderId: `co-${ref}`,
    version,
    status,
    amountPaise: rupees * 100,
    discountPaise: 0,
    description,
    customerNote: null,
    validUntil: sentAt ? hours(sentAt, 24 * 10) : null,
    sentAt,
    respondedAt: null,
    ...extra,
  };
}

interface Seed {
  ref: string;
  kind: 'custom' | 'bulk';
  customer: string;
  status: CustomOrderStatus;
  createdAt: string;
  collection: string;
  description: string;
  quantity?: number;
  size?: string;
  colours?: string;
  design?: string;
  names?: string;
  neededBy?: string;
  quotations?: QuotationVersion[];
  messages?: [RequestMessage['from'], string][];
  notes?: string[];
  orderRef?: string;
}

function request(seed: Seed): AdminRequest {
  const quotations = seed.quotations ?? [];
  const latest = [...quotations].sort((a, b) => b.version - a.version)[0] ?? null;
  const events = [
    { id: `${seed.ref}-e0`, at: seed.createdAt, title: 'Request submitted by the customer', detail: null },
    ...quotations
      .filter((item) => item.sentAt)
      .map((item) => ({
        id: `${seed.ref}-eq${item.version}`,
        at: item.sentAt as string,
        title: `Quotation version ${item.version} sent`,
        detail: null,
      })),
  ];
  return {
    id: `co-${seed.ref}`,
    ref: seed.ref,
    kind: seed.kind,
    userId: seed.customer,
    status: seed.status,
    productRefId: null,
    collectionId: `col-${seed.collection}`,
    description: seed.description,
    quantity: seed.quantity ?? 1,
    requestedSize: seed.size ?? null,
    preferredColours: seed.colours ?? null,
    designPreferences: seed.design ?? null,
    namesOrMessages: seed.names ?? null,
    neededByDate: seed.neededBy ?? null,
    attachments: [],
    latestQuotation: latest,
    orderId: seed.orderRef ? `order-${seed.orderRef}` : null,
    createdAt: seed.createdAt,
    customer: CUSTOMERS[seed.customer] as RequestCustomer,
    collectionName: COLLECTIONS[`col-${seed.collection}`] ?? null,
    quotations,
    messages: (seed.messages ?? []).map(([from, body], index) => ({
      id: `${seed.ref}-m${index}`,
      at: hours(seed.createdAt, 2 + index * 5),
      from,
      body,
    })),
    notes: (seed.notes ?? []).map((body, index) => ({ id: `${seed.ref}-n${index}`, at: hours(seed.createdAt, 1), body })),
    events,
    orderRef: seed.orderRef ?? null,
  };
}

const REQUESTS: AdminRequest[] = [
  request({
    ref: 'CR-2611-0006', kind: 'custom', customer: 'cus-03', status: 'submitted', createdAt: '2026-11-28T14:20:00Z',
    collection: 'pet-portraits', description: 'Portrait of our grey cat sitting on a window ledge, face and whiskers clear.',
    size: 'About 40 cm', colours: 'Grey, white, soft blue background', neededBy: '2026-12-24',
  }),
  request({
    ref: 'CR-2611-0005', kind: 'bulk', customer: 'cus-06', status: 'under_review', createdAt: '2026-11-26T08:00:00Z',
    collection: 'mini-crafts', description: 'Coaster sets with our company logo as year-end gifts for the team.',
    quantity: 40, colours: 'Navy and white', neededBy: '2026-12-20',
    messages: [
      ['customer', 'Can you do the logo in two colours only? We can share the vector file.'],
      ['admin', 'Yes, two colours work well. Please send the file and we will prepare a quotation.'],
    ],
    notes: ['Check yarn stock for navy before quoting; about 2 kg needed.'],
  }),
  request({
    ref: 'CR-2611-0004', kind: 'custom', customer: 'cus-01', status: 'quoted', createdAt: '2026-11-21T10:30:00Z',
    collection: 'custom-frames', description: 'Framed jersey with number 18 and the words "Forever Captain".',
    size: '50 × 60 cm frame', colours: 'Red and black', names: 'Forever Captain',
    quotations: [
      quote('CR-2611-0004', 1, 'sent', 6800, 'Tufted jersey panel, black wooden frame with glass, 50 × 60 cm. Delivery in Visakhapatnam included.', '2026-11-23T09:00:00Z'),
    ],
  }),
  request({
    ref: 'CR-2611-0003', kind: 'bulk', customer: 'cus-08', status: 'quoted', createdAt: '2026-11-12T07:00:00Z',
    collection: 'wedding', description: 'Return gifts for a wedding: small tufted keychains with the couple initials.',
    quantity: 120, names: 'L ♥ P', neededBy: '2026-12-14',
    quotations: [
      quote('CR-2611-0003', 1, 'superseded', 36000, '120 tufted keychains, 6 cm, initials L and P.', '2026-11-14T10:00:00Z'),
      quote('CR-2611-0003', 2, 'sent', 37200, '120 tufted keychains, 6 cm, initials L and P, gift pouch for each.', '2026-11-18T10:00:00Z', {
        discountPaise: 240000,
        customerNote: 'Includes a bulk discount of ₹2,400.',
      }),
    ],
    messages: [['customer', 'Could you add a small pouch for each keychain?']],
  }),
  request({
    ref: 'CR-2611-0002', kind: 'custom', customer: 'cus-07', status: 'rejected', createdAt: '2026-11-05T12:00:00Z',
    collection: 'custom-rugs', description: 'Round rug with a cricket ball design, 90 cm.',
    size: '90 cm round',
    quotations: [
      quote('CR-2611-0002', 1, 'rejected', 14500, 'Round tufted rug, 90 cm, cricket ball design with anti-slip backing.', '2026-11-07T09:00:00Z', {
        respondedAt: '2026-11-09T15:00:00Z',
      }),
    ],
    messages: [['customer', 'Thank you, this is over my budget for now.']],
  }),
  request({
    ref: 'CR-2610-0001', kind: 'custom', customer: 'cus-04', status: 'accepted', createdAt: '2026-10-24T09:00:00Z',
    collection: 'pet-portraits', description: 'Golden retriever portrait from the photo, with his name "Bruno" below.',
    size: '50 cm', names: 'Bruno', orderRef: 'NAT-2610-0001',
    quotations: [
      quote('CR-2610-0001', 1, 'accepted', 11000, 'Tufted pet portrait, 50 cm, name stitched below, ready to hang.', '2026-10-27T10:00:00Z', {
        respondedAt: '2026-10-30T08:00:00Z',
      }),
    ],
  }),
  request({
    ref: 'CR-2610-0000', kind: 'custom', customer: 'cus-02', status: 'withdrawn', createdAt: '2026-10-10T09:00:00Z',
    collection: 'mini-crafts', description: 'A small tufted name plate for a study desk.',
  }),
];

export async function getRequests(): Promise<AdminRequest[]> {
  return [...REQUESTS].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getRequest(ref: string): Promise<AdminRequest | null> {
  return REQUESTS.find((item) => item.ref === ref) ?? null;
}

export async function getRequestsForCustomer(customerId: Uuid): Promise<AdminRequest[]> {
  return (await getRequests()).filter((item) => item.userId === customerId);
}
