'use client';

import type { Collection, CustomisationField, Product, ProductVariant, Subcategory } from '@nat/contracts/entities';
import type { FulfilmentType } from '@nat/contracts/enums';
import { Boxes, Check, Circle, Image as ImageIcon, IndianRupee, Plus, Tag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatInr, parseRupees, plural, toRupeeInput } from '@/shared/lib/format';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StatusBadge } from '@/shared/ui/status-badge';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';
import { FULFILMENT_LABELS, PRODUCT_STATUS } from '../types/labels';

interface VariantRow {
  key: string;
  sku: string;
  size: string;
  colour: string;
  design: string;
  price: string;
  comparePrice: string;
  stock: string;
}

interface PhotoRow {
  key: string;
  name: string;
  url: string;
  alt: string;
}

function toRow(variant: ProductVariant): VariantRow {
  return {
    key: variant.id,
    sku: variant.sku,
    size: variant.size ?? '',
    colour: variant.colour ?? '',
    design: variant.design ?? '',
    price: toRupeeInput(variant.pricePaise),
    comparePrice: variant.comparePricePaise === null ? '' : toRupeeInput(variant.comparePricePaise),
    stock: variant.stockQuantity === null ? '' : String(variant.stockQuantity),
  };
}

let nextKey = 0;
const newKey = (prefix: string) => `${prefix}-${++nextKey}`;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface ProductEditorProps {
  product: Product;
  collections: Collection[];
  subcategories: Subcategory[];
  isNew: boolean;
}

export function ProductEditor({ product, collections, subcategories, isNew }: ProductEditorProps) {
  const [name, setName] = useState(product.name);
  const [slug, setSlug] = useState(product.slug);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [description, setDescription] = useState(product.description);
  const [collectionId, setCollectionId] = useState(product.collectionId);
  const [subcategoryId, setSubcategoryId] = useState(product.subcategoryId ?? '');
  const [type, setType] = useState<FulfilmentType>(product.fulfilmentType);
  const [leadTime, setLeadTime] = useState(product.leadTimeDays === null ? '' : String(product.leadTimeDays));
  const [featured, setFeatured] = useState(product.isFeatured);
  const [freeDelivery, setFreeDelivery] = useState(false);
  const [status, setStatus] = useState(product.status);
  const [variants, setVariants] = useState<VariantRow[]>(product.variants.map(toRow));
  const [fields, setFields] = useState<(CustomisationField & { rowKey: string; optionsText: string })[]>(
    product.customisationFields.map((field) => ({
      ...field,
      rowKey: field.key,
      optionsText: field.options?.join(', ') ?? '',
    })),
  );
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [flash, showFlash] = useFlash();

  const subOptions = subcategories.filter((item) => item.collectionId === collectionId);
  const needsPrice = type !== 'quotation_only';
  const tracksStock = type === 'ready_made';

  const updateVariant = (key: string, patch: Partial<VariantRow>) =>
    setVariants((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const validate = (): boolean => {
    const problems: string[] = [];
    if (!name.trim()) problems.push('Add a product name.');
    if (!slug.trim()) problems.push('Add a web address name (slug).');
    if (!collectionId) problems.push('Choose a collection.');
    if (needsPrice && variants.length === 0) problems.push('Add at least one size or variant with a price.');
    variants.forEach((row, index) => {
      const label = `Variant ${index + 1}`;
      if (!row.sku.trim()) problems.push(`${label}: add a SKU.`);
      if (needsPrice && parseRupees(row.price) === null) problems.push(`${label}: the price must be a rupee amount.`);
      if (row.comparePrice && parseRupees(row.comparePrice) === null)
        problems.push(`${label}: the "was" price must be a rupee amount.`);
      if (tracksStock && !/^\d+$/.test(row.stock)) problems.push(`${label}: stock must be a whole number.`);
    });
    if (type === 'made_to_order' && leadTime && !/^\d+$/.test(leadTime)) problems.push('Lead time must be whole days.');
    photos.forEach((photo, index) => {
      if (!photo.alt.trim()) problems.push(`Photo ${index + 1}: describe the photo for people who cannot see it.`);
    });
    setErrors(problems);
    return problems.length === 0;
  };

  const save = (nextStatus: Product['status'], message: string) => {
    if (!validate()) return;
    setStatus(nextStatus);
    showFlash(message);
  };

  const prices = variants.map((row) => parseRupees(row.price)).filter((value): value is number => value !== null);
  const priceSummary =
    prices.length === 0
      ? needsPrice
        ? 'Not set'
        : 'On quotation'
      : Math.min(...prices) === Math.max(...prices)
        ? formatInr(Math.min(...prices))
        : `From ${formatInr(Math.min(...prices))}`;
  const stockTotal = variants.reduce((sum, row) => sum + (/^\d+$/.test(row.stock) ? Number(row.stock) : 0), 0);
  const soldOut = tracksStock ? variants.filter((row) => row.stock === '0').length : 0;
  const checklist = [
    { label: 'Name', done: Boolean(name.trim()) },
    { label: 'Description', done: Boolean(description.trim()) },
    ...(needsPrice ? [{ label: 'At least one price', done: prices.length > 0 }] : []),
    { label: 'A photo', done: photos.length > 0 },
  ];

  return (
    <form method="post" onSubmit={(event) => event.preventDefault()} noValidate className="flex flex-col gap-6">
      {/* Saving stays in reach while scrolling a long product. */}
      <div className="z-20 flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:sticky sm:top-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={PRODUCT_STATUS[status].tone}>{PRODUCT_STATUS[status].label}</StatusBadge>
            <p className="text-sm text-text-muted">
              {status === 'published'
                ? 'Customers can see and order this product.'
                : status === 'draft'
                  ? 'Only you can see this product.'
                  : 'Hidden from the shop and kept for past orders.'}
            </p>
          </div>
          <Flash message={flash} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonClass('primary')} onClick={() => save(status, 'Changes saved')}>
            {isNew ? 'Save as draft' : 'Save changes'}
          </button>
          {status !== 'published' && (
            <button type="button" className={buttonClass('secondary')} onClick={() => save('published', 'Product published')}>
              Publish
            </button>
          )}
          {status === 'published' && (
            <button type="button" className={buttonClass('secondary')} onClick={() => save('draft', 'Product unpublished')}>
              Unpublish
            </button>
          )}
          {!isNew && status !== 'archived' && (
            <ConfirmDialog
              trigger="Archive"
              triggerVariant="danger"
              danger
              title={`Archive ${name || 'this product'}?`}
              description="It disappears from the shop and from carts. Past orders keep their details. You can restore it later."
              confirmLabel="Archive product"
              onConfirm={() => {
                setStatus('archived');
                showFlash('Product archived');
              }}
            />
          )}
        </div>
      </div>

      {errors.length > 0 && (
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 p-4 text-sm text-danger">
          <p className="font-semibold">Fix these before saving:</p>
          <ul className="mt-1 list-disc pl-5">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <SummaryCards>
        <SummaryCard icon={IndianRupee} label="Price" value={priceSummary} note={plural(variants.length, 'choice')} />
        <SummaryCard
          icon={Boxes}
          label="Stock"
          value={tracksStock ? `${stockTotal} in stock` : 'Made on order'}
          note={
            soldOut > 0 ? (
              <span className="font-semibold text-danger">{plural(soldOut, 'choice')} sold out</span>
            ) : tracksStock ? (
              'Change it in Inventory'
            ) : leadTime ? (
              `${leadTime} days to make`
            ) : undefined
          }
        />
        <SummaryCard icon={Tag} label="Type" value={FULFILMENT_LABELS[type]} note={collections.find((item) => item.id === collectionId)?.name} />
        <SummaryCard
          icon={ImageIcon}
          label="Photos"
          value={photos.length}
          note={photos.length === 0 ? 'Add at least one' : 'First one is the main photo'}
        />
      </SummaryCards>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Details">
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                label="Name"
                required
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (!slugTouched) setSlug(slugify(event.target.value));
                }}
              />
              <TextField
                label="Web address name"
                required
                hint={`Shown as /products/${slug || 'name'}`}
                value={slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setSlug(slugify(event.target.value));
                }}
              />
              <TextAreaField
                label="Description"
                required
                rows={5}
                className="md:col-span-2"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
          </Panel>

          <Panel
            title="Photos"
            description="The first photo is the main one. Uploads go to storage once the API exists."
          >
            <label className={buttonClass('secondary', 'cursor-pointer')}>
              <Plus aria-hidden className="size-4" />
              Add photos
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  setPhotos((rows) => [
                    ...rows,
                    ...files.map((file) => ({ key: newKey('photo'), name: file.name, url: URL.createObjectURL(file), alt: '' })),
                  ]);
                  event.target.value = '';
                }}
              />
            </label>
            {photos.length === 0 ? (
              <p className="mt-3 text-sm text-text-muted">No photos yet. JPEG, PNG or WebP.</p>
            ) : (
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {photos.map((photo, index) => (
                  <li key={photo.key} className="flex gap-3 rounded-xl border border-border p-3">
                    {/* A local preview of a file the admin chose, so next/image is not used. */}
                    <img src={photo.url} alt="" className="size-20 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs text-text-muted">
                        {index === 0 ? 'Main photo · ' : ''}
                        {photo.name}
                      </p>
                      <TextField
                        label="Photo description"
                        required
                        value={photo.alt}
                        onChange={(event) =>
                          setPhotos((rows) =>
                            rows.map((row) => (row.key === photo.key ? { ...row, alt: event.target.value } : row)),
                          )
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setPhotos((rows) => rows.filter((row) => row.key !== photo.key))}
                        className={buttonClass('quiet', 'mt-1 text-danger')}
                      >
                        Remove photo
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Sizes, colours and prices"
            description={
              needsPrice
                ? 'Each row is one choice the customer can buy. Prices are in rupees.'
                : 'Quotation-only products have no fixed price. Rows here are optional starting prices.'
            }
            actions={
              <button
                type="button"
                className={buttonClass('secondary')}
                onClick={() =>
                  setVariants((rows) => [
                    ...rows,
                    {
                      key: newKey('variant'),
                      sku: `NAT-${(slug || 'NEW').slice(0, 10).toUpperCase()}-${rows.length + 1}`,
                      size: '',
                      colour: '',
                      design: '',
                      price: '',
                      comparePrice: '',
                      stock: tracksStock ? '0' : '',
                    },
                  ])
                }
              >
                <Plus aria-hidden className="size-4" />
                Add variant
              </button>
            }
          >
            {variants.length === 0 ? (
              <p className="text-sm text-text-muted">No variants yet.</p>
            ) : (
              <ul className="flex flex-col gap-4">
                {variants.map((row, index) => (
                  <li key={row.key} className="rounded-xl border border-border p-4">
                    <fieldset>
                      <legend className="mb-3 text-sm font-semibold">Variant {index + 1}</legend>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <TextField label="SKU" required value={row.sku} onChange={(e) => updateVariant(row.key, { sku: e.target.value })} />
                        <TextField label="Size" value={row.size} onChange={(e) => updateVariant(row.key, { size: e.target.value })} />
                        <TextField label="Colour" value={row.colour} onChange={(e) => updateVariant(row.key, { colour: e.target.value })} />
                        <TextField label="Design" value={row.design} onChange={(e) => updateVariant(row.key, { design: e.target.value })} />
                        <TextField
                          label="Price (₹)"
                          required={needsPrice}
                          inputMode="decimal"
                          value={row.price}
                          onChange={(e) => updateVariant(row.key, { price: e.target.value })}
                        />
                        <TextField
                          label="Was price (₹)"
                          inputMode="decimal"
                          hint="Shown struck through"
                          value={row.comparePrice}
                          onChange={(e) => updateVariant(row.key, { comparePrice: e.target.value })}
                        />
                        {tracksStock && (
                          <TextField
                            label="Stock"
                            required
                            inputMode="numeric"
                            hint="Change it later from Inventory"
                            value={row.stock}
                            onChange={(e) => updateVariant(row.key, { stock: e.target.value })}
                          />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setVariants((rows) => rows.filter((item) => item.key !== row.key))}
                        className={buttonClass('quiet', 'mt-2 text-danger')}
                      >
                        <Trash2 aria-hidden className="size-4" />
                        Remove variant {index + 1}
                      </button>
                    </fieldset>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Customer choices"
            description="Questions the customer answers when ordering, such as names to stitch."
            actions={
              <button
                type="button"
                className={buttonClass('secondary')}
                onClick={() =>
                  setFields((rows) => [
                    ...rows,
                    { rowKey: newKey('field'), key: `field_${rows.length + 1}`, label: '', type: 'text', required: false, optionsText: '' },
                  ])
                }
              >
                <Plus aria-hidden className="size-4" />
                Add question
              </button>
            }
          >
            {fields.length === 0 ? (
              <p className="text-sm text-text-muted">No questions.</p>
            ) : (
              <ul className="flex flex-col gap-4">
                {fields.map((field, index) => {
                  const patch = (change: Partial<typeof field>) =>
                    setFields((rows) => rows.map((row) => (row.rowKey === field.rowKey ? { ...row, ...change } : row)));
                  return (
                    <li key={field.rowKey} className="rounded-xl border border-border p-4">
                      <fieldset>
                        <legend className="mb-3 text-sm font-semibold">Question {index + 1}</legend>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <TextField label="Question" required value={field.label} onChange={(e) => patch({ label: e.target.value })} />
                          <SelectField
                            label="Answer type"
                            value={field.type}
                            onChange={(e) => patch({ type: e.target.value as CustomisationField['type'] })}
                            options={[
                              { value: 'text', label: 'Short text' },
                              { value: 'textarea', label: 'Long text' },
                              { value: 'select', label: 'Pick from a list' },
                            ]}
                          />
                          {field.type === 'select' && (
                            <TextField
                              label="Choices"
                              required
                              hint="Separate with commas"
                              className="sm:col-span-2"
                              value={field.optionsText}
                              onChange={(e) => patch({ optionsText: e.target.value })}
                            />
                          )}
                          <CheckboxField
                            label="Customer must answer"
                            checked={field.required}
                            onChange={(e) => patch({ required: e.target.checked })}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setFields((rows) => rows.filter((row) => row.rowKey !== field.rowKey))}
                          className={buttonClass('quiet', 'mt-2 text-danger')}
                        >
                          <Trash2 aria-hidden className="size-4" />
                          Remove question {index + 1}
                        </button>
                      </fieldset>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Organisation">
            <div className="flex flex-col gap-4">
              <SelectField
                label="Collection"
                required
                value={collectionId}
                onChange={(event) => {
                  setCollectionId(event.target.value);
                  setSubcategoryId('');
                }}
                options={collections.map((item) => ({ value: item.id, label: item.name }))}
              />
              <SelectField
                label="Subcategory"
                placeholder="None"
                value={subcategoryId}
                onChange={(event) => setSubcategoryId(event.target.value)}
                options={subOptions.map((item) => ({ value: item.id, label: item.isVisible ? item.name : `${item.name} (hidden)` }))}
              />
              <SelectField
                label="Product type"
                value={type}
                onChange={(event) => setType(event.target.value as FulfilmentType)}
                hint={
                  type === 'ready_made'
                    ? 'Kept in stock and sent from stock.'
                    : type === 'made_to_order'
                      ? 'Made after the order is placed, at a fixed price.'
                      : 'Customer asks for a quotation instead of buying.'
                }
                options={Object.entries(FULFILMENT_LABELS).map(([value, label]) => ({ value, label }))}
              />
              {type === 'made_to_order' && (
                <TextField
                  label="Making time (days)"
                  inputMode="numeric"
                  value={leadTime}
                  onChange={(event) => setLeadTime(event.target.value)}
                />
              )}
            </div>
          </Panel>

          <Panel title="Shop display">
            <div className="flex flex-col gap-4">
              <CheckboxField
                label="Featured"
                hint="Can be picked for the landing and customer home pages."
                checked={featured}
                onChange={(event) => setFeatured(event.target.checked)}
              />
              <CheckboxField
                label="Free delivery"
                hint="Overrides the area charge for orders with this product."
                checked={freeDelivery}
                onChange={(event) => setFreeDelivery(event.target.checked)}
              />
            </div>
          </Panel>

          <Panel title="Before publishing">
            <ul className="flex flex-col gap-2 text-sm">
              {checklist.map((item) => (
                <li key={item.label} className="flex items-center gap-2">
                  {item.done ? (
                    <Check aria-hidden className="size-4 shrink-0 text-success" />
                  ) : (
                    <Circle aria-hidden className="size-4 shrink-0 text-text-muted" />
                  )}
                  <span className={item.done ? '' : 'font-semibold'}>{item.label}</span>
                  <span className="sr-only">{item.done ? 'done' : 'missing'}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </form>
  );
}
