import type { DeliveryRules, Promotion, ServiceArea } from '@nat/contracts/pricing';
import { shopPaths } from '@nat/contracts/paths';
import { readAsAdmin } from '@/shared/lib/admin-server';

/** Offers and delivery areas, read from the API. The server works out every discount and delivery charge. */

export async function getPromotions(): Promise<Promotion[]> {
  return (await readAsAdmin<Promotion[]>(shopPaths.admin.promotions)).data;
}

export async function getDeliverySetup(): Promise<{ areas: ServiceArea[]; rules: DeliveryRules }> {
  return (await readAsAdmin<{ areas: ServiceArea[]; rules: DeliveryRules }>(shopPaths.admin.serviceAreas)).data;
}

/** Offers currently allowed on the landing or home page, for the content screen. */
export async function getDisplayableOffers(): Promise<{ value: string; label: string }[]> {
  return (await getPromotions()).filter((item) => item.isActive).map((item) => ({ value: item.id, label: item.name }));
}
