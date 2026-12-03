'use client';

import type { AdminProduct } from '@nat/contracts/catalog';
import type { Collection } from '@nat/contracts/entities';
import type { FulfilmentType } from '@nat/contracts/enums';
import { Archive, CircleCheck, Layers, PackageX, PencilLine } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { plural } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { SelectField } from '@/shared/ui/form-field';
import { ListCard } from '@/shared/ui/list-card';
import { Records } from '@/shared/ui/records';
import { StageCards } from '@/shared/ui/stage-cards';
import { StatusBadge } from '@/shared/ui/status-badge';
import { ProductPicture } from '@/shared/ui/product-picture';
import { FULFILMENT_LABELS, lowestPrice, priceText, PRODUCT_STATUS, soldOutCount, stockText } from '../types/labels';

type Filter = 'all' | 'published' | 'soldout' | 'draft' | 'archived';
type Sort = 'name' | 'cheapest' | 'dearest';

function matches(product: AdminProduct, filter: Filter): boolean {
  if (filter === 'all') return true;
  if (filter === 'soldout') return product.status === 'published' && soldOutCount(product) > 0;
  return product.status === filter;
}

export function ProductList({ products, collections }: { products: AdminProduct[]; collections: Collection[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [type, setType] = useState<FulfilmentType | ''>('');
  const [sort, setSort] = useState<Sort>('name');

  const collectionName = Object.fromEntries(collections.map((item) => [item.id, item.name]));
  const count = (value: Filter) => products.filter((product) => matches(product, value)).length;
  const extraFilters = [collectionId, type].filter(Boolean).length;

  const visible = products
    .filter((product) => {
      if (!matches(product, filter)) return false;
      if (collectionId && product.collectionId !== collectionId) return false;
      if (type && product.fulfilmentType !== type) return false;
      const q = query.trim().toLowerCase();
      return !q || product.name.toLowerCase().includes(q) || product.variants.some((v) => v.sku.toLowerCase().includes(q));
    })
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      // Products priced on quotation go last either way.
      const left = lowestPrice(a);
      const right = lowestPrice(b);
      if (left === null || right === null) return left === right ? 0 : left === null ? 1 : -1;
      return sort === 'cheapest' ? left - right : right - left;
    });

  return (
    <div className="flex flex-col gap-6">
      <StageCards<Filter>
        label="Show products"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All products', hint: 'Everything in the catalogue', icon: Layers, count: products.length },
          { value: 'published', label: 'Published', hint: 'Customers can see these', icon: CircleCheck, count: count('published') },
          {
            value: 'soldout',
            label: 'Sold out',
            hint: 'A choice has no stock',
            icon: PackageX,
            count: count('soldout'),
            alert: count('soldout') > 0,
          },
          { value: 'draft', label: 'Drafts', hint: 'Only you see these', icon: PencilLine, count: count('draft') },
          { value: 'archived', label: 'Archived', hint: 'Removed from the shop', icon: Archive, count: count('archived') },
        ]}
      />

      <ListCard
        label="Product list"
        search={{ label: 'Search products', value: query, onChange: setQuery, placeholder: 'Name or SKU' }}
        sort={{
          value: sort,
          onChange: setSort,
          options: [
            { value: 'name', label: 'Name A to Z' },
            { value: 'cheapest', label: 'Lowest price' },
            { value: 'dearest', label: 'Highest price' },
          ],
        }}
        filterCount={extraFilters}
        filters={
          <>
            <SelectField
              label="Collection"
              placeholder="All collections"
              value={collectionId}
              onChange={(event) => setCollectionId(event.target.value)}
              options={collections.map((item) => ({ value: item.id, label: item.name }))}
            />
            <SelectField
              label="Product type"
              placeholder="All types"
              value={type}
              onChange={(event) => setType(event.target.value as FulfilmentType | '')}
              options={Object.entries(FULFILMENT_LABELS).map(([value, label]) => ({ value, label }))}
            />
          </>
        }
        summary={
          <>
            Showing <strong className="text-text">{plural(visible.length, 'product')}</strong>
          </>
        }
        onClear={
          query || extraFilters > 0 || filter !== 'all'
            ? () => {
                setQuery('');
                setCollectionId('');
                setType('');
                setFilter('all');
              }
            : undefined
        }
      >
        {visible.length === 0 ? (
          <EmptyState title="No products match">Try another card, or clear the search and filters.</EmptyState>
        ) : (
          <Records
            caption="Products"
            rows={visible}
            rowKey={(product) => product.id}
            minWidth="56rem"
            columns={[
              {
                header: 'Product',
                cell: (product) => (
                  <div className="flex items-center gap-3">
                    <ProductPicture id={product.id} name={product.name} size="lg" />
                    <div className="min-w-0">
                      <Link href={routes.product(product.id)} className="font-semibold text-brand hover:underline">
                        {product.name}
                      </Link>
                      <p className="text-xs text-text-muted">
                        {collectionName[product.collectionId] ?? 'No collection'}
                        {product.isFeatured && ' · Featured'}
                      </p>
                    </div>
                  </div>
                ),
              },
              { header: 'Type', cell: (product) => FULFILMENT_LABELS[product.fulfilmentType] },
              {
                header: 'Price',
                align: 'right',
                cell: (product) => (
                  <>
                    <span className="font-semibold">{priceText(product)}</span>
                    {product.variants.length > 1 && (
                      <p className="text-xs text-text-muted">{product.variants.length} choices</p>
                    )}
                  </>
                ),
              },
              {
                header: 'Stock',
                cell: (product) => {
                  const empty = soldOutCount(product);
                  return (
                    <>
                      {stockText(product)}
                      {empty > 0 && (
                        <p className="text-xs font-semibold text-danger">{plural(empty, 'choice')} sold out</p>
                      )}
                    </>
                  );
                },
              },
              {
                header: 'Status',
                cell: (product) => (
                  <StatusBadge tone={PRODUCT_STATUS[product.status].tone}>{PRODUCT_STATUS[product.status].label}</StatusBadge>
                ),
              },
              {
                header: 'Edit',
                action: true,
                cell: (product) => (
                  <Link href={routes.product(product.id)} className={buttonClass('secondary', 'whitespace-nowrap')}>
                    Edit<span className="sr-only"> {product.name}</span>
                  </Link>
                ),
              },
            ]}
          />
        )}
      </ListCard>
    </div>
  );
}
