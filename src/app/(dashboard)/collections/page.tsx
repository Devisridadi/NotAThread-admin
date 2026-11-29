import type { Metadata } from 'next';
import { CollectionManager, getCollections, getProducts, getSubcategories } from '@/modules/catalog';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Collections' };

export default async function AdminCollectionsPage() {
  const [collections, subcategories, products] = await Promise.all([getCollections(), getSubcategories(), getProducts()]);
  const productCounts: Record<string, number> = {};
  for (const product of products) productCounts[product.collectionId] = (productCounts[product.collectionId] ?? 0) + 1;
  return (
    <Page
      title="Collections"
      description="Order the five collections, show or hide them, and manage their subcategories."
    >
      <PreviewNotice />
      <CollectionManager collections={collections} subcategories={subcategories} productCounts={productCounts} />
    </Page>
  );
}
