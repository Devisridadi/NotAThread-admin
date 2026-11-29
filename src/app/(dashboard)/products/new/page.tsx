import type { Metadata } from 'next';
import { blankProduct, getCollections, getSubcategories, ProductEditor } from '@/modules/catalog';
import { routes } from '@/shared/lib/routes';
import { BackLink } from '@/shared/ui/back-link';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'New product' };

export default async function NewProductPage() {
  const [collections, subcategories] = await Promise.all([getCollections(), getSubcategories()]);
  return (
    <Page title="New product" back={<BackLink href={routes.section('products')}>Products</BackLink>}>
      <PreviewNotice />
      <ProductEditor product={blankProduct()} collections={collections} subcategories={subcategories} isNew />
    </Page>
  );
}
