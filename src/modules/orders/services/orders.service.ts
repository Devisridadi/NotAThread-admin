/** Server components: orders, read from the API. The server alone decides totals and status changes. */
import type { Uuid } from '@nat/contracts/entities';
import { shopPaths } from '@nat/contracts/paths';
import { readAsAdmin, readOptionalAsAdmin } from '@/shared/lib/admin-server';
import type { AdminOrder } from '../types/admin-order';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Shop orders, newest first (the latest 100, each complete, in one answer). */
export async function getOrders(): Promise<AdminOrder[]> {
  return (await readAsAdmin<AdminOrder[]>(`${shopPaths.admin.orders}?detail=full&pageSize=100`)).data;
}

/** The latest orders of both kinds, for the dashboard. */
export async function getLatestOrders(count: number): Promise<AdminOrder[]> {
  const lists = await Promise.all(
    (['regular', 'custom'] as const).map((type) => readAsAdmin<AdminOrder[]>(`${shopPaths.admin.orders}?detail=full&type=${type}&pageSize=${count}`)),
  );
  return lists.flatMap((answer) => answer.data).sort((a, b) => b.placedAt.localeCompare(a.placedAt)).slice(0, count);
}

/** A shop order or a custom order, by reference or id. */
export async function getOrder(ref: string): Promise<AdminOrder | null> {
  return (await readOptionalAsAdmin<AdminOrder>(shopPaths.admin.order(ref)))?.data ?? null;
}

export async function getOrdersForCustomer(customerId: Uuid): Promise<AdminOrder[]> {
  if (!UUID.test(customerId)) return [];
  const lists = await Promise.all(
    (['regular', 'custom'] as const).map((type) => readAsAdmin<AdminOrder[]>(`${shopPaths.admin.orders}?detail=full&pageSize=100&type=${type}&customer=${customerId}`)),
  );
  return lists.flatMap((answer) => answer.data).sort((a, b) => b.placedAt.localeCompare(a.placedAt));
}

/** Orders waiting on the admin, shop and custom, for the delivery screen. */
export async function getDeliveryQueue(): Promise<AdminOrder[]> {
  const queue = await Promise.all(
    (['regular', 'custom'] as const).flatMap((type) =>
      (['ready_for_delivery', 'out_for_delivery'] as const).map((status) =>
        readAsAdmin<AdminOrder[]>(`${shopPaths.admin.orders}?detail=full&status=${status}&type=${type}&pageSize=100`),
      ),
    ),
  );
  return queue.flatMap((answer) => answer.data);
}
