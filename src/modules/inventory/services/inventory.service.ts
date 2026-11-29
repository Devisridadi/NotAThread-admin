import type { IsoDateTime, Paise } from '@nat/contracts/entities';

/*
 * SAMPLE DATA. Quantities and costs are placeholders. Replace with GET /admin/inventory and
 * GET /admin/materials once the API exists. Every stock change is written to audit_logs (D14).
 * These admin-only shapes are not in @nat/contracts yet; add them there before the endpoints are built.
 */

export interface StockRow {
  variantId: string;
  sku: string;
  productName: string;
  variantLabel: string;
  onHand: number;
  /** Held by orders that are placed but not yet delivered. */
  reserved: number;
  lowAt: number;
}

export interface StockMove {
  id: string;
  at: IsoDateTime;
  sku: string;
  change: number;
  kind: 'received' | 'correction' | 'damaged' | 'order' | 'cancelled_order';
  reason: string;
}

export interface MadeToOrderRow {
  productId: string;
  productName: string;
  accepting: boolean;
  leadTimeDays: number;
  openOrders: number;
}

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

const STOCK: StockRow[] = [
  { variantId: 'var-panda-spectacle-holder-1', sku: 'NAT-PANDA-SPEC-1', productName: 'Panda Spectacle Holder', variantLabel: 'Black and white', onHand: 6, reserved: 1, lowAt: 3 },
  { variantId: 'var-tufted-coaster-set-1', sku: 'NAT-TUFTED-COA-1', productName: 'Tufted Coaster Set', variantLabel: 'Lavender', onHand: 2, reserved: 1, lowAt: 3 },
  { variantId: 'var-tufted-coaster-set-2', sku: 'NAT-TUFTED-COA-2', productName: 'Tufted Coaster Set', variantLabel: 'Sand', onHand: 0, reserved: 0, lowAt: 3 },
  { variantId: 'var-tufted-coaster-set-3', sku: 'NAT-TUFTED-COA-3', productName: 'Tufted Coaster Set', variantLabel: 'Plum', onHand: 11, reserved: 2, lowAt: 3 },
  { variantId: 'var-game-controller-mats-1', sku: 'NAT-GAME-CONTR-1', productName: 'Game Controller Mats', variantLabel: 'Grey', onHand: 4, reserved: 1, lowAt: 2 },
  { variantId: 'var-mini-bag-charm-1', sku: 'NAT-MINI-BAG-C-1', productName: 'Mini Bag Charm (draft)', variantLabel: 'Peach', onHand: 0, reserved: 0, lowAt: 5 },
];

const MOVES: StockMove[] = [
  { id: 'sm-1', at: '2026-11-29T05:10:00Z', sku: 'NAT-PANDA-SPEC-1', change: -1, kind: 'order', reason: 'Order NAT-2611-0012' },
  { id: 'sm-2', at: '2026-11-28T09:40:00Z', sku: 'NAT-TUFTED-COA-3', change: -2, kind: 'order', reason: 'Order NAT-2611-0011' },
  { id: 'sm-3', at: '2026-11-26T11:00:00Z', sku: 'NAT-TUFTED-COA-3', change: 8, kind: 'received', reason: 'New batch finished' },
  { id: 'sm-4', at: '2026-11-20T16:00:00Z', sku: 'NAT-TUFTED-COA-2', change: -1, kind: 'damaged', reason: 'Colour ran during washing test' },
  { id: 'sm-5', at: '2026-11-03T13:30:00Z', sku: 'NAT-TUFTED-COA-2', change: 1, kind: 'cancelled_order', reason: 'Order NAT-2611-0004 cancelled' },
];

const MADE_TO_ORDER: MadeToOrderRow[] = [
  { productId: 'prd-biscuit-rug', productName: 'Biscuit Rug', accepting: true, leadTimeDays: 14, openOrders: 1 },
  { productId: 'prd-couple-monogram-wedding-piece', productName: 'Couple Monogram Piece', accepting: true, leadTimeDays: 10, openOrders: 1 },
  { productId: 'prd-bow-mirror-frame', productName: 'Bow Mirror Frame', accepting: false, leadTimeDays: 12, openOrders: 1 },
];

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

export async function getStock(): Promise<{ rows: StockRow[]; moves: StockMove[]; madeToOrder: MadeToOrderRow[] }> {
  return { rows: STOCK, moves: MOVES, madeToOrder: MADE_TO_ORDER };
}

export async function getMaterials(): Promise<{ materials: Material[]; moves: MaterialMove[] }> {
  return { materials: MATERIALS, moves: MATERIAL_MOVES };
}

/** Counts for the dashboard. */
export async function getStockAlerts(): Promise<{ low: number; out: number; materialsLow: number }> {
  const available = (row: StockRow) => row.onHand - row.reserved;
  return {
    low: STOCK.filter((row) => available(row) > 0 && available(row) <= row.lowAt).length,
    out: STOCK.filter((row) => available(row) <= 0).length,
    materialsLow: MATERIALS.filter((item) => item.onHand <= item.reorderAt).length,
  };
}
