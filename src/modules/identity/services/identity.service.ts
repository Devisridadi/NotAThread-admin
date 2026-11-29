import type { Address, User, Uuid } from '@nat/contracts/entities';

/*
 * SAMPLE DATA. Names are made up; emails use example.com and phone numbers are not real.
 * Replace with GET /admin/customers and GET /admin/customers/:id once the API exists.
 */

export interface AdminCustomer extends User {
  addresses: Address[];
  lastSeenAt: string | null;
}

function address(id: string, name: string, phone: string, city: 'Visakhapatnam' | 'Anakapalli'): Address {
  return {
    id: `adr-${id}`,
    label: 'Home',
    recipientName: name,
    phoneE164: phone,
    line1: 'Sample house 12, Sample street',
    line2: null,
    landmark: null,
    city,
    state: 'Andhra Pradesh',
    pinCode: city === 'Visakhapatnam' ? '530017' : '531001',
    isDefault: true,
  };
}

function customer(
  n: number,
  name: string,
  city: 'Visakhapatnam' | 'Anakapalli',
  createdAt: string,
  extra: Partial<AdminCustomer> = {},
): AdminCustomer {
  const id = `cus-0${n}`;
  const phone = `+91900000000${n}`;
  const first = name.split(' ')[0]?.toLowerCase() ?? 'customer';
  return {
    id,
    role: 'customer',
    name,
    email: `${first}.sample@example.com`,
    mobileE164: phone,
    hasPassword: true,
    hasGoogle: false,
    status: 'active',
    createdAt,
    addresses: [address(id, name, phone, city)],
    lastSeenAt: '2026-11-28T10:00:00Z',
    ...extra,
  };
}

const CUSTOMERS: AdminCustomer[] = [
  customer(1, 'Aarav Sharma', 'Visakhapatnam', '2026-09-02T08:00:00Z', { hasGoogle: true }),
  customer(2, 'Meera Rao', 'Visakhapatnam', '2026-09-15T08:00:00Z'),
  customer(3, 'Kiran Varma', 'Anakapalli', '2026-10-01T08:00:00Z'),
  customer(4, 'Divya Reddy', 'Visakhapatnam', '2026-10-05T08:00:00Z', { hasGoogle: true, hasPassword: false }),
  customer(5, 'Rahul Naidu', 'Anakapalli', '2026-10-09T08:00:00Z'),
  customer(6, 'Sneha Patnaik', 'Visakhapatnam', '2026-10-18T08:00:00Z'),
  customer(7, 'Vikram Raju', 'Visakhapatnam', '2026-11-02T08:00:00Z'),
  customer(8, 'Lakshmi Prasad', 'Visakhapatnam', '2026-11-01T08:00:00Z'),
  customer(9, 'Arjun Kumar', 'Visakhapatnam', '2026-11-20T08:00:00Z', {
    hasGoogle: true,
    hasPassword: false,
    mobileE164: null,
    addresses: [],
    lastSeenAt: null,
  }),
];

export async function getCustomers(): Promise<AdminCustomer[]> {
  return [...CUSTOMERS].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getCustomer(id: Uuid): Promise<AdminCustomer | null> {
  return CUSTOMERS.find((item) => item.id === id) ?? null;
}
