import type { Metadata } from 'next';
import { CollectionManager, getCollections, getProductCounts, getSubcategories } from '@/modules/catalog';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Collections' };

export default async function AdminCollectionsPage() {
  const [collections, subcategories, productCounts] = await Promise.all([getCollections(), getSubcategories(), getProductCounts()]);
  return (
    <Page
      title="Collections"
      description="Add collections, order them, show or hide them, and manage their subcategories."
    >
      <CollectionManager collections={collections} subcategories={subcategories} productCounts={productCounts} />
    </Page>
  );
}
