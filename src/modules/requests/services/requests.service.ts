/** Server components: custom and bulk requests, read from the API (every change is audited, D14). */
import type { Uuid } from '@nat/contracts/entities';
import { shopPaths } from '@nat/contracts/paths';
import type { AdminRequest } from '@nat/contracts/requests';
import { readAsAdmin, readOptionalAsAdmin } from '@/shared/lib/admin-server';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Newest first (the latest 100, each complete, in one answer). */
export async function getRequests(): Promise<AdminRequest[]> {
  return (await readAsAdmin<AdminRequest[]>(`${shopPaths.admin.customOrders}?pageSize=100`)).data;
}

export async function getRequest(ref: string): Promise<AdminRequest | null> {
  return (await readOptionalAsAdmin<AdminRequest>(shopPaths.admin.customOrder(ref)))?.data ?? null;
}

export async function getRequestsForCustomer(customerId: Uuid): Promise<AdminRequest[]> {
  if (!UUID.test(customerId)) return [];
  return (await readAsAdmin<AdminRequest[]>(`${shopPaths.admin.customOrders}?pageSize=100&customer=${customerId}`)).data;
}
