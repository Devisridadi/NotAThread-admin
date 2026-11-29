import type { Metadata } from 'next';
import Link from 'next/link';
import { getCollections, getProducts, ProductList } from '@/modules/catalog';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Products' };

export default async function AdminProductsPage() {
  const [products, collections] = await Promise.all([getProducts(), getCollections()]);
  return (
    <Page
      title="Products"
      description="Create, publish and archive products, and set their prices and variants."
      actions={
        <Link href={routes.newProduct()} className={buttonClass('primary')}>
          New product
        </Link>
      }
    >
      <PreviewNotice />
      <ProductList products={products} collections={collections} />
    </Page>
  );
}
