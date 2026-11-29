'use client';

import type { Collection, Product } from '@nat/contracts/entities';
import type { FulfilmentType } from '@nat/contracts/enums';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { formatInr } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { EmptyState } from '@/shared/ui/empty-state';
import { FilterTabs } from '@/shared/ui/filter-tabs';
import { SelectField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { SearchBox } from '@/shared/ui/search-box';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Table, Td, Th } from '@/shared/ui/table';
import { Thumb } from '@/shared/ui/thumb';
import { FULFILMENT_LABELS, PRODUCT_STATUS } from '../types/labels';

type StatusFilter = 'all' | Product['status'];

function priceText(product: Product): string {
  const prices = product.variants.map((variant) => variant.pricePaise);
  if (prices.length === 0) return 'On quotation';
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  return low === high ? formatInr(low) : `${formatInr(low)} to ${formatInr(high)}`;
}

function stockText(product: Product): string {
  if (product.fulfilmentType !== 'ready_made') return 'Made on order';
  const total = product.variants.reduce((sum, variant) => sum + (variant.stockQuantity ?? 0), 0);
  return total === 0 ? 'Out of stock' : `${total} in stock`;
}

export function ProductList({ products, collections }: { products: Product[]; collections: Collection[] }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [collectionId, setCollectionId] = useState('');
  const [type, setType] = useState<FulfilmentType | ''>('');

  const collectionName = useMemo(
    () => Object.fromEntries(collections.map((item) => [item.id, item.name])),
    [collections],
  );

  const visible = products.filter((product) => {
    const q = query.trim().toLowerCase();
    if (q && !product.name.toLowerCase().includes(q) && !product.variants.some((v) => v.sku.toLowerCase().includes(q)))
      return false;
    if (status !== 'all' && product.status !== status) return false;
    if (collectionId && product.collectionId !== collectionId) return false;
    if (type && product.fulfilmentType !== type) return false;
    return true;
  });

  const count = (value: Product['status']) => products.filter((item) => item.status === value).length;

  return (
    <Panel flush>
      <div className="flex flex-col gap-4 border-b border-border p-5">
        <FilterTabs
          label="Product status"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All', count: products.length },
            { value: 'published', label: 'Published', count: count('published') },
            { value: 'draft', label: 'Drafts', count: count('draft') },
            { value: 'archived', label: 'Archived', count: count('archived') },
          ]}
        />
        <div className="grid gap-3 md:grid-cols-3">
          <SearchBox label="Search" value={query} onChange={setQuery} placeholder="Name or SKU" />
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
        </div>
      </div>
      {visible.length === 0 ? (
        <EmptyState title="No products match">Change the search or filters.</EmptyState>
      ) : (
        <Table caption="Products" minWidth="52rem">
          <thead>
            <tr>
              <Th>Product</Th>
              <Th>Collection</Th>
              <Th>Type</Th>
              <Th>Price</Th>
              <Th>Stock</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {visible.map((product) => (
              <tr key={product.id} className="hover:bg-surface-muted/30">
                <Td>
                  <div className="flex items-center gap-3">
                    <Thumb name={product.name} size="sm" />
                    <div>
                      <Link href={routes.product(product.id)} className="font-semibold text-brand hover:underline">
                        {product.name}
                      </Link>
                      {product.isFeatured && <p className="text-xs text-text-muted">Featured</p>}
                    </div>
                  </div>
                </Td>
                <Td>{collectionName[product.collectionId] ?? 'None'}</Td>
                <Td>{FULFILMENT_LABELS[product.fulfilmentType]}</Td>
                <Td className="tabular-nums">{priceText(product)}</Td>
                <Td>{stockText(product)}</Td>
                <Td>
                  <StatusBadge tone={PRODUCT_STATUS[product.status].tone}>{PRODUCT_STATUS[product.status].label}</StatusBadge>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Panel>
  );
}
