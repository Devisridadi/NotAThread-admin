import type { Collection, Product, ProductVariant, Subcategory, Uuid } from '@nat/contracts/entities';
import type { FulfilmentType } from '@nat/contracts/enums';

/*
 * SAMPLE DATA. Names follow the customer site; prices, SKUs and stock are placeholders.
 * Replace the bodies with GET /admin/products, /admin/collections and /admin/subcategories once the API exists.
 */

function collection(sortOrder: number, slug: string, name: string, description: string, isVisible = true): Collection {
  return { id: `col-${slug}`, slug, name, description, image: null, sortOrder, isVisible };
}

const COLLECTIONS: Collection[] = [
  collection(1, 'wedding', 'Wedding', 'Couple monograms, names and floral borders spun in wool.'),
  collection(2, 'custom-frames', 'Custom Frames', 'Framed tufted artwork and mirrors, made around your idea.'),
  collection(3, 'pet-portraits', 'Custom Pet Portraits', 'Every whisker, ear tilt and soulful gaze held in yarn.'),
  collection(4, 'mini-crafts', 'Mini Crafts', 'Small tufted pieces for desks, bags and gifting.'),
  collection(5, 'custom-rugs', 'Custom Rugs', 'Sculpted rugs in the shapes and characters you love.'),
];

function sub(collectionSlug: string, sortOrder: number, slug: string, name: string, isVisible = true): Subcategory {
  return { id: `sub-${slug}`, collectionId: `col-${collectionSlug}`, slug, name, sortOrder, isVisible };
}

const SUBCATEGORIES: Subcategory[] = [
  sub('wedding', 1, 'monograms', 'Monograms'),
  sub('wedding', 2, 'name-boards', 'Name boards'),
  sub('custom-frames', 1, 'jersey-frames', 'Jersey frames'),
  sub('custom-frames', 2, 'mirror-frames', 'Mirror frames'),
  sub('pet-portraits', 1, 'dogs', 'Dogs'),
  sub('pet-portraits', 2, 'cats', 'Cats'),
  sub('mini-crafts', 1, 'desk-pieces', 'Desk pieces'),
  sub('mini-crafts', 2, 'coasters', 'Coasters'),
  sub('mini-crafts', 3, 'bag-charms', 'Bag charms', false),
  sub('custom-rugs', 1, 'character-rugs', 'Character rugs'),
  sub('custom-rugs', 2, 'shaped-rugs', 'Shaped rugs'),
];

interface VariantSeed {
  size?: string;
  colour?: string;
  priceRupees: number;
  stock?: number | null;
}

function variants(slug: string, seeds: VariantSeed[]): ProductVariant[] {
  return seeds.map((seed, index) => ({
    id: `var-${slug}-${index + 1}`,
    sku: `NAT-${slug.slice(0, 10).toUpperCase()}-${index + 1}`,
    size: seed.size ?? null,
    colour: seed.colour ?? null,
    design: null,
    pricePaise: seed.priceRupees * 100,
    comparePricePaise: null,
    inStock: seed.stock === undefined || seed.stock === null ? true : seed.stock > 0,
    stockQuantity: seed.stock ?? null,
  }));
}

interface ProductSeed {
  slug: string;
  name: string;
  collection: string;
  subcategory?: string;
  type: FulfilmentType;
  status?: Product['status'];
  variants?: VariantSeed[];
  leadTimeDays?: number;
  featured?: boolean;
  rating?: [number, number];
}

function product(seed: ProductSeed): Product {
  return {
    id: `prd-${seed.slug}`,
    slug: seed.slug,
    name: seed.name,
    description: 'Sample description. Replace it with the real product story, materials and care notes.',
    collectionId: `col-${seed.collection}`,
    subcategoryId: seed.subcategory ? `sub-${seed.subcategory}` : null,
    fulfilmentType: seed.type,
    status: seed.status ?? 'published',
    images: [],
    variants: variants(seed.slug, seed.variants ?? []),
    leadTimeDays: seed.leadTimeDays ?? null,
    customisationFields:
      seed.type === 'made_to_order'
        ? [{ key: 'names', label: 'Names or initials', type: 'text', required: true }]
        : [],
    isFeatured: seed.featured ?? false,
    ratingAverage: seed.rating ? seed.rating[0] : null,
    ratingCount: seed.rating ? seed.rating[1] : 0,
  };
}

const PRODUCTS: Product[] = [
  product({
    slug: 'biscuit-rug', name: 'Biscuit Rug', collection: 'custom-rugs', subcategory: 'shaped-rugs',
    type: 'made_to_order', leadTimeDays: 14, featured: true, rating: [4.8, 6],
    variants: [{ size: '60 × 40 cm', priceRupees: 8999 }, { size: '90 × 60 cm', priceRupees: 12999 }],
  }),
  product({
    slug: 'couple-monogram-wedding-piece', name: 'Couple Monogram Piece', collection: 'wedding', subcategory: 'monograms',
    type: 'made_to_order', leadTimeDays: 10, featured: true, rating: [5, 4],
    variants: [{ size: '45 cm round', priceRupees: 7499 }],
  }),
  product({
    slug: 'golden-soul-pet-portrait', name: 'Golden Soul Pet Portrait', collection: 'pet-portraits', subcategory: 'dogs',
    type: 'quotation_only', featured: true,
  }),
  product({
    slug: 'panda-spectacle-holder', name: 'Panda Spectacle Holder', collection: 'mini-crafts', subcategory: 'desk-pieces',
    type: 'ready_made', featured: true, rating: [4.6, 9],
    variants: [{ colour: 'Black and white', priceRupees: 3499, stock: 6 }],
  }),
  product({
    slug: 'tufted-coaster-set', name: 'Tufted Coaster Set', collection: 'mini-crafts', subcategory: 'coasters',
    type: 'ready_made', rating: [4.5, 3],
    variants: [
      { colour: 'Lavender', priceRupees: 1299, stock: 2 },
      { colour: 'Sand', priceRupees: 1299, stock: 0 },
      { colour: 'Plum', priceRupees: 1299, stock: 11 },
    ],
  }),
  product({
    slug: 'mini-bag-charm', name: 'Mini Bag Charm', collection: 'mini-crafts', subcategory: 'bag-charms',
    type: 'ready_made', status: 'draft',
    variants: [{ colour: 'Peach', priceRupees: 599, stock: 0 }],
  }),
  product({
    slug: 'framed-jersey-tribute', name: 'Framed Jersey Tribute', collection: 'custom-frames', subcategory: 'jersey-frames',
    type: 'quotation_only',
  }),
  product({
    slug: 'bow-mirror-frame', name: 'Bow Mirror Frame', collection: 'custom-frames', subcategory: 'mirror-frames',
    type: 'made_to_order', leadTimeDays: 12,
    variants: [{ size: '30 cm', priceRupees: 4999 }],
  }),
  product({
    slug: 'game-controller-mats', name: 'Game Controller Mats', collection: 'mini-crafts', subcategory: 'desk-pieces',
    type: 'ready_made',
    variants: [{ colour: 'Grey', priceRupees: 1899, stock: 4 }],
  }),
  product({
    slug: 'web-hero-round-rug', name: 'Web Hero Round Rug', collection: 'custom-rugs', subcategory: 'character-rugs',
    type: 'quotation_only',
  }),
  product({
    slug: 'name-board-classic', name: 'Classic Name Board', collection: 'wedding', subcategory: 'name-boards',
    type: 'made_to_order', status: 'archived', leadTimeDays: 8,
    variants: [{ size: '60 × 30 cm', priceRupees: 5499 }],
  }),
];

export async function getCollections(): Promise<Collection[]> {
  return [...COLLECTIONS].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getSubcategories(): Promise<Subcategory[]> {
  return [...SUBCATEGORIES].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getProducts(): Promise<Product[]> {
  return PRODUCTS;
}

export async function getProduct(id: Uuid): Promise<Product | null> {
  return PRODUCTS.find((item) => item.id === id) ?? null;
}

/** Name and id of every published product, for pickers in other screens. */
export async function getProductChoices(): Promise<{ value: Uuid; label: string }[]> {
  return PRODUCTS.filter((item) => item.status === 'published').map((item) => ({ value: item.id, label: item.name }));
}

export async function getCollectionChoices(): Promise<{ value: Uuid; label: string }[]> {
  return (await getCollections()).map((item) => ({ value: item.id, label: item.name }));
}

/** An empty product for the "New product" screen. */
export function blankProduct(): Product {
  return {
    id: 'new',
    slug: '',
    name: '',
    description: '',
    collectionId: COLLECTIONS[0]?.id ?? '',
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
  };
}
