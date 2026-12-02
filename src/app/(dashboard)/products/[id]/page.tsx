import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCollections, getProduct, getSubcategories, ProductEditor } from '@/modules/catalog';
import { getSettings } from '@/modules/content';
import { routes } from '@/shared/lib/routes';
import { BackLink } from '@/shared/ui/back-link';
import { Page } from '@/shared/ui/page';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct(decodeURIComponent((await params).id));
  return { title: product ? product.name : 'Product not found' };
}

export default async function EditProductPage({ params }: Props) {
  const product = await getProduct(decodeURIComponent((await params).id));
  if (!product) notFound();
  const [collections, subcategories, settings] = await Promise.all([getCollections(), getSubcategories(), getSettings()]);
  return (
    <Page title={product.name} back={<BackLink href={routes.section('products')}>Products</BackLink>}>
      <ProductEditor product={product} collections={collections} subcategories={subcategories} isNew={false} lowStockDefault={settings.lowStockDefault} />
    </Page>
  );
}
