'use client';

import type { Collection, Subcategory } from '@nat/contracts/entities';
import { ArrowDown, ArrowUp, Eye, EyeOff, FolderTree, Layers, Package, Plus } from 'lucide-react';
import { useState } from 'react';
import { plural } from '@/shared/lib/format';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { buttonClass } from '@/shared/ui/button-styles';
import { Flash, useFlash } from '@/shared/ui/flash';
import { TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StatusBadge } from '@/shared/ui/status-badge';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';

const ICON_BUTTON =
  'inline-flex size-11 items-center justify-center rounded-full border border-border text-brand hover:bg-surface-muted disabled:opacity-40';

function move<T>(list: T[], index: number, offset: -1 | 1): T[] {
  const target = index + offset;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  if (item !== undefined) copy.splice(target, 0, item);
  return copy;
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

interface CollectionManagerProps {
  collections: Collection[];
  subcategories: Subcategory[];
  productCounts: Record<string, number>;
}

export function CollectionManager({ collections: initial, subcategories: initialSubs, productCounts }: CollectionManagerProps) {
  const [collections, setCollections] = useState(initial);
  const [subs, setSubs] = useState(initialSubs);
  const [flash, showFlash] = useFlash();

  const patchCollection = (id: string, patch: Partial<Collection>) =>
    setCollections((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const patchSub = (id: string, patch: Partial<Subcategory>) =>
    setSubs((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const shown = collections.filter((item) => item.isVisible).length;
  const hiddenSubs = subs.filter((item) => !item.isVisible).length;
  const products = Object.values(productCounts).reduce((sum, value) => sum + value, 0);

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards>
        <SummaryCard icon={Layers} label="Collections shown" value={`${shown} of ${collections.length}`} note="In this order on the site" />
        <SummaryCard icon={FolderTree} label="Subcategories" value={subs.length} note={hiddenSubs ? `${hiddenSubs} hidden` : 'All shown'} />
        <SummaryCard icon={Package} label="Products" value={products} note="Across every collection" />
      </SummaryCards>
      <Flash message={flash} />
      <ol className="grid items-start gap-4 2xl:grid-cols-2">
        {collections.map((collection, index) => {
          const own = subs.filter((item) => item.collectionId === collection.id);
          return (
            <li key={collection.id}>
              <Panel
                title={`${index + 1}. ${collection.name}`}
                description={`${plural(productCounts[collection.id] ?? 0, 'product')} · /collections/${collection.slug}`}
                actions={
                  <>
                    <StatusBadge tone={collection.isVisible ? 'success' : 'neutral'}>
                      {collection.isVisible ? 'Shown' : 'Hidden'}
                    </StatusBadge>
                    <button
                      type="button"
                      className={ICON_BUTTON}
                      disabled={index === 0}
                      aria-label={`Move ${collection.name} up`}
                      onClick={() => {
                        setCollections((list) => move(list, index, -1));
                        showFlash(`${collection.name} moved up`);
                      }}
                    >
                      <ArrowUp aria-hidden className="size-4" />
                    </button>
                    <button
                      type="button"
                      className={ICON_BUTTON}
                      disabled={index === collections.length - 1}
                      aria-label={`Move ${collection.name} down`}
                      onClick={() => {
                        setCollections((list) => move(list, index, 1));
                        showFlash(`${collection.name} moved down`);
                      }}
                    >
                      <ArrowDown aria-hidden className="size-4" />
                    </button>
                    <button
                      type="button"
                      className={buttonClass('secondary')}
                      onClick={() => {
                        patchCollection(collection.id, { isVisible: !collection.isVisible });
                        showFlash(`${collection.name} ${collection.isVisible ? 'hidden' : 'shown'}`);
                      }}
                    >
                      {collection.isVisible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
                      {collection.isVisible ? 'Hide' : 'Show'}
                    </button>
                  </>
                }
              >
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">
                    Edit name and description
                  </summary>
                  <form
                    {...previewSubmit((data) => {
                      const name = text(data, 'name');
                      if (!name) return;
                      patchCollection(collection.id, { name, description: text(data, 'description') || null });
                      showFlash(`${name} saved`);
                    })}
                    className="mt-3 grid gap-3 md:grid-cols-2"
                  >
                    <TextField label="Name" name="name" required defaultValue={collection.name} />
                    <TextField label="Web address name" name="slug" required defaultValue={collection.slug} readOnly hint="Fixed after launch so links keep working" />
                    <TextAreaField label="Description" name="description" className="md:col-span-2" defaultValue={collection.description ?? ''} />
                    <div>
                      <button type="submit" className={buttonClass('primary')}>
                        Save collection
                      </button>
                    </div>
                  </form>
                </details>

                <h3 className="mt-4 font-sans text-sm font-semibold">Subcategories</h3>
                {own.length === 0 ? (
                  <p className="mt-1 text-sm text-text-muted">None yet. Products can sit directly in the collection.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
                    {own.map((sub, subIndex) => (
                      <li key={sub.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                        <form
                          {...previewSubmit((data) => {
                            const name = text(data, 'name');
                            if (!name) return;
                            patchSub(sub.id, { name });
                            showFlash(`Renamed to ${name}`);
                          })}
                          className="flex min-w-0 grow basis-64 items-center gap-2"
                        >
                          <TextField
                            label={`Name of subcategory ${subIndex + 1}`}
                            hideLabel
                            name="name"
                            required
                            defaultValue={sub.name}
                            className="min-w-0 flex-1"
                          />
                          <button type="submit" className={buttonClass('quiet')}>
                            Rename
                          </button>
                        </form>
                        <StatusBadge tone={sub.isVisible ? 'success' : 'neutral'}>{sub.isVisible ? 'Shown' : 'Hidden'}</StatusBadge>
                        <button
                          type="button"
                          className={ICON_BUTTON}
                          disabled={subIndex === 0}
                          aria-label={`Move ${sub.name} up`}
                          onClick={() => {
                            const others = subs.filter((item) => item.collectionId !== collection.id);
                            setSubs([...others, ...move(own, subIndex, -1)]);
                          }}
                        >
                          <ArrowUp aria-hidden className="size-4" />
                        </button>
                        <button
                          type="button"
                          className={ICON_BUTTON}
                          disabled={subIndex === own.length - 1}
                          aria-label={`Move ${sub.name} down`}
                          onClick={() => {
                            const others = subs.filter((item) => item.collectionId !== collection.id);
                            setSubs([...others, ...move(own, subIndex, 1)]);
                          }}
                        >
                          <ArrowDown aria-hidden className="size-4" />
                        </button>
                        <button
                          type="button"
                          className={buttonClass('secondary')}
                          onClick={() => {
                            patchSub(sub.id, { isVisible: !sub.isVisible });
                            showFlash(`${sub.name} ${sub.isVisible ? 'hidden' : 'shown'}`);
                          }}
                        >
                          {sub.isVisible ? 'Hide' : 'Show'}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <form
                  {...previewSubmit((data, form) => {
                    const name = text(data, 'name');
                    if (!name) return;
                    setSubs((list) => [
                      ...list,
                      {
                        id: `sub-new-${Date.now()}`,
                        collectionId: collection.id,
                        slug: slugify(name),
                        name,
                        sortOrder: own.length + 1,
                        isVisible: true,
                      },
                    ]);
                    form.reset();
                    showFlash(`${name} added to ${collection.name}`);
                  })}
                  className="mt-3 flex flex-wrap items-end gap-2"
                >
                  <TextField label={`New subcategory in ${collection.name}`} name="name" required className="min-w-0 flex-1" />
                  <button type="submit" className={buttonClass('secondary')}>
                    <Plus aria-hidden className="size-4" />
                    Add
                  </button>
                </form>
              </Panel>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
