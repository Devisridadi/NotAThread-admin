/** Server components: customer accounts. Accounts are never deleted. */
import type { Uuid } from '@nat/contracts/entities';
import type { AdminCustomer } from '@nat/contracts/identity/admin';
import { shopPaths } from '@nat/contracts/paths';
import { readAsAdmin, readOptionalAsAdmin } from '@/shared/lib/admin-server';

export type { AdminCustomer };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The latest 200, newest first. */
export async function getCustomers(): Promise<AdminCustomer[]> {
  return (await readAsAdmin<AdminCustomer[]>(`${shopPaths.admin.customers}?pageSize=200`)).data;
}

export async function getCustomer(id: Uuid): Promise<AdminCustomer | null> {
  if (!UUID.test(id)) return null;
  return (await readOptionalAsAdmin<AdminCustomer>(shopPaths.admin.customer(id)))?.data ?? null;
}
