import type { AdminProduct } from '@nat/contracts/catalog';
import type { FulfilmentType } from '@nat/contracts/enums';
import { formatInr } from '@/shared/lib/format';
import type { BadgeTone } from '@/shared/ui/status-badge';

export const FULFILMENT_LABELS: Record<FulfilmentType, string> = {
  ready_made: 'Ready-made',
  made_to_order: 'Made to order',
  quotation_only: 'Quotation only',
};

export const PRODUCT_STATUS: Record<AdminProduct['status'], { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  published: { label: 'Published', tone: 'success' },
  archived: { label: 'Archived', tone: 'warning' },
};

export function lowestPrice(product: AdminProduct): number | null {
  return product.variants.length === 0 ? null : Math.min(...product.variants.map((variant) => variant.pricePaise));
}

export function priceText(product: AdminProduct): string {
  const low = lowestPrice(product);
  if (low === null) return 'On quotation';
  const high = Math.max(...product.variants.map((variant) => variant.pricePaise));
  return low === high ? formatInr(low) : `${formatInr(low)} to ${formatInr(high)}`;
}

export function stockText(product: AdminProduct): string {
  if (product.fulfilmentType !== 'ready_made') return 'Made on order';
  const total = product.variants.reduce((sum, variant) => sum + (variant.stockQuantity ?? 0), 0);
  return total === 0 ? 'Out of stock' : `${total} in stock`;
}

/** Choices of a ready-made product that have nothing left. */
export function soldOutCount(product: AdminProduct): number {
  if (product.fulfilmentType !== 'ready_made') return 0;
  return product.variants.filter((variant) => (variant.stockQuantity ?? 0) === 0).length;
}
