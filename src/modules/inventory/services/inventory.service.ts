import type { IsoDateTime, Paise } from '@nat/contracts/entities';
import type { StockOverview } from '@nat/contracts/inventory';
import { shopPaths } from '@nat/contracts/paths';
import { readAsAdmin } from '@/shared/lib/admin-server';

/*
 * Ready-made stock and made-to-order availability come from the API (every change is audited, D14).
 * SAMPLE DATA: the materials register below is connected with task 14.
 */

export interface Material {
  id: string;
  name: string;
  category: 'yarn' | 'backing' | 'frame' | 'adhesive' | 'packaging' | 'other';
  unit: 'kg' | 'm' | 'sq m' | 'piece' | 'litre';
  onHand: number;
  reorderAt: number;
  costPerUnitPaise: Paise;
  supplier: string | null;
}

export interface MaterialMove {
  id: string;
  at: IsoDateTime;
  materialId: string;
  change: number;
  kind: 'purchase' | 'usage' | 'wastage' | 'correction';
  note: string | null;
  costPaise: Paise | null;
  orderRef: string | null;
}

const MATERIALS: Material[] = [
  { id: 'mat-yarn-acrylic-plum', name: 'Acrylic yarn, plum', category: 'yarn', unit: 'kg', onHand: 3.5, reorderAt: 2, costPerUnitPaise: 65000, supplier: 'Sample yarn supplier' },
  { id: 'mat-yarn-acrylic-navy', name: 'Acrylic yarn, navy', category: 'yarn', unit: 'kg', onHand: 0.8, reorderAt: 2, costPerUnitPaise: 65000, supplier: 'Sample yarn supplier' },
  { id: 'mat-yarn-wool-sand', name: 'Wool blend yarn, sand', category: 'yarn', unit: 'kg', onHand: 5, reorderAt: 2, costPerUnitPaise: 120000, supplier: null },
  { id: 'mat-primary-cloth', name: 'Primary tufting cloth', category: 'backing', unit: 'm', onHand: 12, reorderAt: 5, costPerUnitPaise: 45000, supplier: 'Sample fabric store' },
  { id: 'mat-felt-backing', name: 'Felt backing', category: 'backing', unit: 'm', onHand: 4, reorderAt: 5, costPerUnitPaise: 18000, supplier: null },
  { id: 'mat-latex-glue', name: 'Latex carpet glue', category: 'adhesive', unit: 'litre', onHand: 2.5, reorderAt: 1, costPerUnitPaise: 42000, supplier: null },
  { id: 'mat-frame-50x60', name: 'Wooden frame 50 × 60 cm', category: 'frame', unit: 'piece', onHand: 3, reorderAt: 2, costPerUnitPaise: 90000, supplier: 'Sample frame maker' },
  { id: 'mat-gift-box', name: 'Gift box, medium', category: 'packaging', unit: 'piece', onHand: 25, reorderAt: 10, costPerUnitPaise: 3500, supplier: null },
];

const MATERIAL_MOVES: MaterialMove[] = [
  { id: 'mm-1', at: '2026-11-26T10:00:00Z', materialId: 'mat-yarn-acrylic-plum', change: -0.6, kind: 'usage', note: 'Biscuit rug', costPaise: null, orderRef: 'NAT-2611-0010' },
  { id: 'mm-2', at: '2026-11-22T10:00:00Z', materialId: 'mat-primary-cloth', change: 10, kind: 'purchase', note: null, costPaise: 450000, orderRef: null },
  { id: 'mm-3', at: '2026-11-21T15:00:00Z', materialId: 'mat-latex-glue', change: -0.4, kind: 'usage', note: 'Monogram backing', costPaise: null, orderRef: 'NAT-2611-0009' },
  { id: 'mm-4', at: '2026-11-18T12:00:00Z', materialId: 'mat-felt-backing', change: -0.5, kind: 'wastage', note: 'Cut wrong size', costPaise: null, orderRef: null },
];

export async function getStock(): Promise<StockOverview> {
  return (await readAsAdmin<StockOverview>(shopPaths.admin.inventory)).data;
}

export async function getMaterials(): Promise<{ materials: Material[]; moves: MaterialMove[] }> {
  return { materials: MATERIALS, moves: MATERIAL_MOVES };
}

/** Counts for the dashboard. */
export async function getStockAlerts(): Promise<{ low: number; out: number; materialsLow: number }> {
  const { rows } = await getStock();
  return {
    low: rows.filter((row) => row.onHand > 0 && row.onHand <= row.lowAt).length,
    out: rows.filter((row) => row.onHand <= 0).length,
    materialsLow: MATERIALS.filter((item) => item.onHand <= item.reorderAt).length,
  };
}
