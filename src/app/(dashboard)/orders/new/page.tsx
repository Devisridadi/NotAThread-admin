import type { Metadata } from 'next';
import { getProducts } from '@/modules/catalog';
import { getCustomer } from '@/modules/identity';
import { NewOrderForm, type ProductChoice } from '@/modules/orders';
import { routes } from '@/shared/lib/routes';
import { BackLink } from '@/shared/ui/back-link';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Add order' };

type Props = { searchParams: Promise<{ customer?: string }> };

export default async function NewOrderPage({ searchParams }: Props) {
  const { customer } = await searchParams;
  const [products, buyer] = await Promise.all([getProducts(), customer ? getCustomer(customer) : null]);
  const choices: ProductChoice[] = products
    .filter((product) => product.status !== 'archived')
    .flatMap((product) =>
      product.variants.map((variant) => {
        const detail = [variant.size, variant.colour, variant.design].filter(Boolean).join(', ') || variant.sku;
        return {
          variantId: variant.id,
          label: `${product.name} (${detail})${product.status === 'draft' ? ' · draft' : ''}`,
          pricePaise: variant.pricePaise,
          stock: product.fulfilmentType === 'ready_made' ? (variant.stockQuantity ?? 0) : null,
        };
      }),
    )
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <Page
      title="Add order"
      description="For something sold on WhatsApp, Instagram, by phone or in person."
      back={<BackLink href={routes.section('orders')}>Orders</BackLink>}
      narrow
    >
      <NewOrderForm products={choices} initialBuyer={buyer} />
    </Page>
  );
}
