'use client';

import type { Collection, Subcategory } from '@nat/contracts/entities';
import { ArrowDown, ArrowUp, Eye, EyeOff, FolderTree, ImagePlus, Layers, Package, Plus } from 'lucide-react';
import { useState } from 'react';
import { plural } from '@/shared/lib/format';
import { adminRequest, problemsOf, uploadPicture } from '@/shared/lib/admin-client';
import { text } from '@/shared/lib/form-text';
import { shopPaths } from '@nat/contracts/paths';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { buttonClass } from '@/shared/ui/button-styles';
import { Flash, useFlash } from '@/shared/ui/flash';

/** A form that is handled in the page. `post` keeps typed values out of the address bar if it is sent too early. */
const handle = (onValid: (data: FormData, form: HTMLFormElement) => void) => ({
  method: 'post' as const,
  onSubmit: (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onValid(new FormData(event.currentTarget), event.currentTarget);
  },
});
import { TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StatusBadge } from '@/shared/ui/status-badge';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';
import { Thumb } from '@/shared/ui/thumb';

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
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  /** Saves on the server first; the screen changes only when the server has accepted it. */
  const run = async (work: () => Promise<void>, done: string) => {
    setBusy(true);
    setProblems([]);
    try {
      await work();
      showFlash(done);
      router.refresh();
    } catch (error) {
      setProblems(problemsOf(error));
    } finally {
      setBusy(false);
    }
  };

  const saveCollection = (
    collection: Collection,
    patch: Partial<Pick<Collection, 'name' | 'description' | 'isVisible'>> & { imageFileId?: string | null },
    done: string,
    before?: () => Promise<{ imageFileId: string | null }>,
  ) =>
    run(async () => {
      const next = { ...collection, ...patch };
      // A new picture is uploaded first; the collection is saved only once the picture is ready.
      const imageFileId = before ? (await before()).imageFileId : patch.imageFileId !== undefined ? patch.imageFileId : (collection.image?.id ?? null);
      const saved = await adminRequest<Collection>(shopPaths.admin.collection(collection.id), {
        method: 'PUT',
        body: { name: next.name, slug: next.slug, description: next.description, imageFileId, isVisible: next.isVisible },
      });
      setCollections((list) => list.map((item) => (item.id === saved.id ? saved : item)));
    }, done);

  const changePicture = (collection: Collection, file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProblems(['Choose a JPG, PNG or WebP picture.']);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProblems(['That picture is over 5 MB. Choose a smaller one.']);
      return;
    }
    void saveCollection(collection, {}, `New picture for ${collection.name} saved`, async () => ({
      imageFileId: (await uploadPicture(file, 'collection')).fileId,
    }));
  };

  const saveSub = (sub: Subcategory, patch: Partial<Pick<Subcategory, 'name' | 'isVisible'>>, done: string) =>
    run(async () => {
      const next = { ...sub, ...patch };
      const saved = await adminRequest<Subcategory>(shopPaths.admin.subcategory(sub.id), {
        method: 'PUT',
        body: { collectionId: sub.collectionId, name: next.name, slug: sub.slug, isVisible: next.isVisible },
      });
      setSubs((list) => list.map((item) => (item.id === saved.id ? saved : item)));
    }, done);

  const reorderCollections = (next: Collection[], done: string) =>
    run(async () => {
      await adminRequest(shopPaths.admin.collectionsReorder, { method: 'POST', body: { ids: next.map((item) => item.id) } });
      setCollections(next);
    }, done);

  const reorderSubs = (collectionId: string, ordered: Subcategory[]) =>
    run(async () => {
      await adminRequest(shopPaths.admin.subcategoriesReorder, { method: 'POST', body: { ids: ordered.map((item) => item.id) } });
      setSubs((list) => [...list.filter((item) => item.collectionId !== collectionId), ...ordered]);
    }, 'Order saved');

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
      {problems.length > 0 && (
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 p-4 text-sm text-danger">
          {problems.map((item) => (
            <p key={item}>{item}</p>
          ))}
        </div>
      )}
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
                      disabled={index === 0 || busy}
                      aria-label={`Move ${collection.name} up`}
                      onClick={() => void reorderCollections(move(collections, index, -1), `${collection.name} moved up`)}
                    >
                      <ArrowUp aria-hidden className="size-4" />
                    </button>
                    <button
                      type="button"
                      className={ICON_BUTTON}
                      disabled={index === collections.length - 1 || busy}
                      aria-label={`Move ${collection.name} down`}
                      onClick={() => void reorderCollections(move(collections, index, 1), `${collection.name} moved down`)}
                    >
                      <ArrowDown aria-hidden className="size-4" />
                    </button>
                    <button
                      type="button"
                      className={buttonClass('secondary')}
                      disabled={busy}
                      onClick={() => void saveCollection(collection, { isVisible: !collection.isVisible }, `${collection.name} ${collection.isVisible ? 'hidden' : 'shown'}`)}
                    >
                      {collection.isVisible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
                      {collection.isVisible ? 'Hide' : 'Show'}
                    </button>
                  </>
                }
              >
                <div className="mb-2 flex items-center gap-3">
                  <Thumb
                    name={collection.name}
                    size="lg"
                    picture={collection.image ? { url: collection.image.thumbUrl ?? collection.image.url, cutout: collection.image.transparent ?? false } : undefined}
                  />
                  <div className="flex min-w-0 flex-col gap-2">
                    <p className="text-sm text-text-muted">{collection.description}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className={`${buttonClass('secondary')} cursor-pointer ${busy ? 'pointer-events-none opacity-50' : ''}`}>
                        <ImagePlus aria-hidden className="size-4" />
                        {collection.image ? 'Change picture' : 'Add picture'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={busy}
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            event.currentTarget.value = '';
                            if (file) changePicture(collection, file);
                          }}
                        />
                      </label>
                      {collection.image && (
                        <button
                          type="button"
                          className={buttonClass('quiet')}
                          disabled={busy}
                          onClick={() => void saveCollection(collection, { imageFileId: null }, `Picture removed from ${collection.name}`)}
                        >
                          Remove picture
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-text-muted">A square picture works best, 800 pixels wide or more. JPG, PNG or WebP, up to 5 MB.</p>
                  </div>
                </div>
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">
                    Edit name and description
                  </summary>
                  <form
                    {...handle((data) => {
                      const name = text(data, 'name');
                      if (!name) return;
                      void saveCollection(collection, { name, description: text(data, 'description') || null }, `${name} saved`);
                    })}
                    className="mt-3 grid gap-3 md:grid-cols-2"
                  >
                    <TextField label="Name" name="name" required defaultValue={collection.name} />
                    <TextField label="Web address name" name="slug" required defaultValue={collection.slug} readOnly hint="Fixed after launch so links keep working" />
                    <TextAreaField label="Description" name="description" className="md:col-span-2" defaultValue={collection.description ?? ''} />
                    <div>
                      <button type="submit" disabled={busy} className={buttonClass('primary')}>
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
                          {...handle((data) => {
                            const name = text(data, 'name');
                            if (!name) return;
                            void saveSub(sub, { name }, `Renamed to ${name}`);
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
                          disabled={subIndex === 0 || busy}
                          aria-label={`Move ${sub.name} up`}
                          onClick={() => void reorderSubs(collection.id, move(own, subIndex, -1))}
                        >
                          <ArrowUp aria-hidden className="size-4" />
                        </button>
                        <button
                          type="button"
                          className={ICON_BUTTON}
                          disabled={subIndex === own.length - 1 || busy}
                          aria-label={`Move ${sub.name} down`}
                          onClick={() => void reorderSubs(collection.id, move(own, subIndex, 1))}
                        >
                          <ArrowDown aria-hidden className="size-4" />
                        </button>
                        <button
                          type="button"
                          className={buttonClass('secondary')}
                          disabled={busy}
                          onClick={() => void saveSub(sub, { isVisible: !sub.isVisible }, `${sub.name} ${sub.isVisible ? 'hidden' : 'shown'}`)}
                        >
                          {sub.isVisible ? 'Hide' : 'Show'}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <form
                  {...handle((data, form) => {
                    const name = text(data, 'name');
                    if (!name) return;
                    void run(async () => {
                      const added = await adminRequest<Subcategory>(shopPaths.admin.subcategories, {
                        method: 'POST',
                        body: { collectionId: collection.id, name, slug: slugify(name) },
                      });
                      setSubs((list) => [...list, added]);
                      form.reset();
                    }, `${name} added to ${collection.name}`);
                  })}
                  className="mt-3 flex flex-wrap items-end gap-2"
                >
                  <TextField label={`New subcategory in ${collection.name}`} name="name" required className="min-w-0 flex-1" />
                  <button type="submit" disabled={busy} className={buttonClass('secondary')}>
                    <Plus aria-hidden className="size-4" />
                    Add
                  </button>
                </form>
              </Panel>
            </li>
          );
        })}
      </ol>

      <Panel title="New collection" description="It shows on the shop at once, after the others. Hide it until its products are ready.">
        <form
          {...handle((data, form) => {
            const name = text(data, 'name');
            const slug = slugify(name);
            if (!name) return;
            if (!slug) {
              setProblems(['Use at least one letter or number in the name.']);
              return;
            }
            void run(async () => {
              const added = await adminRequest<Collection>(shopPaths.admin.collections, {
                method: 'POST',
                body: { name, slug, description: text(data, 'description') || null, imageFileId: null, isVisible: true },
              });
              setCollections((list) => [...list, added]);
              form.reset();
            }, `${name} added`);
          })}
          className="grid gap-3 md:grid-cols-2"
        >
          <TextField label="Name" name="name" required hint="The web address name is made from it and cannot change later" />
          <TextAreaField label="Description" name="description" className="md:col-span-2" />
          <div>
            <button type="submit" disabled={busy} className={buttonClass('primary')}>
              <Plus aria-hidden className="size-4" />
              Add collection
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
