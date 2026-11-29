import type { Product } from '@nat/contracts/entities';
import type { FulfilmentType } from '@nat/contracts/enums';
import type { BadgeTone } from '@/shared/ui/status-badge';

export const FULFILMENT_LABELS: Record<FulfilmentType, string> = {
  ready_made: 'Ready-made',
  made_to_order: 'Made to order',
  quotation_only: 'Quotation only',
};

export const PRODUCT_STATUS: Record<Product['status'], { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  published: { label: 'Published', tone: 'success' },
  archived: { label: 'Archived', tone: 'warning' },
};
