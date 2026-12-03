import type { AdminProduct } from '@nat/contracts/catalog';
import type { Collection, Subcategory, Uuid } from '@nat/contracts/entities';
import { shopPaths } from '@nat/contracts/paths';
import { readAsAdmin, readOptionalAsAdmin } from '@/shared/lib/admin-server';

/** The collections and products the shop has now, read from the API. */

interface AdminCollection extends Collection {
  subcategories: Subcategory[];
  publishedProducts: number;
}

async function collectionRows(): Promise<AdminCollection[]> {
  return (await readAsAdmin<AdminCollection[]>(shopPaths.admin.collections)).data;
}

export async function getCollections(): Promise<Collection[]> {
  return (await collectionRows()).map(({ subcategories: _subcategories, publishedProducts: _count, ...collection }) => collection);
}

export async function getSubcategories(): Promise<Subcategory[]> {
  return (await readAsAdmin<Subcategory[]>(shopPaths.admin.subcategories)).data;
}

/** Published products in each collection, by collection id. */
export async function getProductCounts(): Promise<Record<Uuid, number>> {
  return Object.fromEntries((await collectionRows()).map((item) => [item.id, item.publishedProducts]));
}

export async function getProducts(): Promise<AdminProduct[]> {
  const found: AdminProduct[] = [];
  for (let page = 1; page <= 10; page += 1) {
    const answer = await readAsAdmin<AdminProduct[]>(`${shopPaths.admin.products}?page=${page}&pageSize=100`);
    found.push(...answer.data);
    if (!answer.pagination || page >= answer.pagination.totalPages) break;
  }
  return found;
}

export async function getProduct(id: Uuid): Promise<AdminProduct | null> {
  return (await readOptionalAsAdmin<AdminProduct>(shopPaths.admin.product(id)))?.data ?? null;
}

/** Name and id of every published product, for pickers in other screens. */
export async function getProductChoices(): Promise<{ value: Uuid; label: string }[]> {
  return (await getProducts()).filter((item) => item.status === 'published').map((item) => ({ value: item.id, label: item.name }));
}

export async function getCollectionChoices(): Promise<{ value: Uuid; label: string }[]> {
  return (await getCollections()).map((item) => ({ value: item.id, label: item.name }));
}

/** The main photo of each published product, for the content editor's featured pieces. */
export async function getProductPhotos(): Promise<Record<string, { url: string; alt: string; cutout: boolean; fileId: string }>> {
  return Object.fromEntries(
    (await getProducts()).flatMap((item) => {
      const image = item.images[0];
      return item.status === 'published' && image
        ? [[item.id, { url: image.thumbUrl ?? image.url, alt: image.alt ?? item.name, cutout: image.transparent ?? false, fileId: image.id }] as const]
        : [];
    }),
  );
}

/** The main picture of every product that has one, found by product id, variant id or name. */
export async function getPictures(): Promise<Record<string, { url: string; cutout: boolean }>> {
  const found: Record<string, { url: string; cutout: boolean }> = {};
  for (const item of await getProducts()) {
    const image = item.images[0];
    if (!image) continue;
    const picture = { url: image.thumbUrl ?? image.url, cutout: image.transparent ?? false };
    for (const key of [item.id, ...item.variants.map((variant) => variant.id)]) found[key] = picture;
    // Two products may share a name: a published one wins.
    if (item.status === 'published' || !found[item.name]) found[item.name] = picture;
  }
  return found;
}

/** An empty product for the "New product" screen. */
export function blankProduct(firstCollectionId: Uuid): AdminProduct {
  return {
    id: 'new',
    slug: '',
    name: '',
    description: '',
    collectionId: firstCollectionId,
    subcategoryId: null,
    fulfilmentType: 'ready_made',
    status: 'draft',
    images: [],
    variants: [],
    leadTimeDays: null,
    customisationFields: [],
    isFeatured: false,
    ratingAverage: null,
    ratingCount: 0,
    createdAt: new Date(0).toISOString(),
    updatedAt: new Date(0).toISOString(),
    freeDelivery: false,
    showStock: false,
    acceptingOrders: true,
    isSample: false,
  };
}
