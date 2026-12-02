import type { Metadata } from 'next';
import { blankProduct, getCollections, getSubcategories, ProductEditor } from '@/modules/catalog';
import { getSettings } from '@/modules/content';
import { routes } from '@/shared/lib/routes';
import { BackLink } from '@/shared/ui/back-link';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'New product' };

export default async function NewProductPage() {
  const [collections, subcategories, settings] = await Promise.all([getCollections(), getSubcategories(), getSettings()]);
  return (
    <Page title="New product" back={<BackLink href={routes.section('products')}>Products</BackLink>}>
      <ProductEditor product={blankProduct(collections[0]?.id ?? '')} collections={collections} subcategories={subcategories} isNew lowStockDefault={settings.lowStockDefault} />
    </Page>
  );
}
