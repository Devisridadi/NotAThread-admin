/** Server components: ready-made stock, made-to-order availability and materials (every change is audited, D14). */
import type { MaterialRegisterView, StockOverview } from '@nat/contracts/inventory';
import { shopPaths } from '@nat/contracts/paths';
import { readAsAdmin } from '@/shared/lib/admin-server';

export async function getStock(): Promise<StockOverview> {
  return (await readAsAdmin<StockOverview>(shopPaths.admin.inventory)).data;
}

export async function getMaterials(): Promise<MaterialRegisterView> {
  return (await readAsAdmin<MaterialRegisterView>(shopPaths.admin.materials)).data;
}
