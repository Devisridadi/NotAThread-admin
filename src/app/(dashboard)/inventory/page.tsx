import type { Metadata } from 'next';
import { getStock, StockManager } from '@/modules/inventory';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Inventory' };

export default async function AdminInventoryPage() {
  const { rows, moves, madeToOrder } = await getStock();
  return (
    <Page
      title="Inventory"
      description="Stock for ready-made pieces, made-to-order availability, and every stock change with its reason."
    >
      <PreviewNotice />
      <StockManager rows={rows} moves={moves} madeToOrder={madeToOrder} />
    </Page>
  );
}
