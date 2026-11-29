import type { IsoDateTime, Paise } from '@nat/contracts/entities';

/*
 * SAMPLE DATA. Offers, PIN codes and charges are placeholders that must be confirmed before launch.
 * Replace with GET /admin/promotions and GET /admin/service-areas once the API exists. The server checks
 * eligibility and works out every discount and delivery charge (ARCHITECTURE.md D10, D17).
 * These admin-only shapes are not in @nat/contracts yet; add them there before the endpoints are built.
 */

export type PromotionKind = 'coupon' | 'automatic' | 'first_order' | 'free_delivery' | 'festival';

export interface Promotion {
  id: string;
  name: string;
  kind: PromotionKind;
  /** Only coupons have a code. */
  code: string | null;
  discountType: 'percent' | 'fixed' | 'free_delivery';
  /** Percent as a whole number, or paise for a fixed amount. */
  value: number;
  minOrderPaise: Paise;
  maxDiscountPaise: Paise | null;
  startsAt: IsoDateTime;
  endsAt: IsoDateTime | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  usedCount: number;
  isActive: boolean;
  /** When false, a coupon cannot be added on top of an automatic discount. */
  stackable: boolean;
  showOnLanding: boolean;
  showOnHome: boolean;
  /** Empty means every collection. */
  collectionIds: string[];
}

export interface ServiceArea {
  id: string;
  pinCode: string;
  city: string;
  chargePaise: Paise;
  isActive: boolean;
}

export interface DeliveryRules {
  /** Orders at or above this value travel free. Null turns the rule off. */
  freeAbovePaise: Paise | null;
  notServiceableMessage: string;
}

const PROMOTIONS: Promotion[] = [
  {
    id: 'promo-welcome', name: 'First order welcome', kind: 'first_order', code: null, discountType: 'fixed', value: 50000,
    minOrderPaise: 300000, maxDiscountPaise: null, startsAt: '2026-11-01T00:00:00Z', endsAt: null, usageLimit: null,
    perCustomerLimit: 1, usedCount: 4, isActive: true, stackable: false, showOnLanding: true, showOnHome: true, collectionIds: [],
  },
  {
    id: 'promo-sample500', name: 'Sample coupon', kind: 'coupon', code: 'SAMPLE500', discountType: 'fixed', value: 50000,
    minOrderPaise: 500000, maxDiscountPaise: null, startsAt: '2026-11-10T00:00:00Z', endsAt: '2026-12-31T18:29:00Z', usageLimit: 50,
    perCustomerLimit: 1, usedCount: 1, isActive: true, stackable: true, showOnLanding: false, showOnHome: true, collectionIds: [],
  },
  {
    id: 'promo-wedding-season', name: 'Wedding season', kind: 'festival', code: null, discountType: 'percent', value: 10,
    minOrderPaise: 0, maxDiscountPaise: 150000, startsAt: '2026-12-01T00:00:00Z', endsAt: '2027-02-28T18:29:00Z', usageLimit: null,
    perCustomerLimit: null, usedCount: 0, isActive: true, stackable: false, showOnLanding: true, showOnHome: true,
    collectionIds: ['col-wedding'],
  },
  {
    id: 'promo-free-delivery', name: 'Free delivery on mini crafts', kind: 'free_delivery', code: null, discountType: 'free_delivery', value: 0,
    minOrderPaise: 200000, maxDiscountPaise: null, startsAt: '2026-10-01T00:00:00Z', endsAt: '2026-10-31T18:29:00Z', usageLimit: null,
    perCustomerLimit: null, usedCount: 7, isActive: true, stackable: true, showOnLanding: false, showOnHome: false,
    collectionIds: ['col-mini-crafts'],
  },
  {
    id: 'promo-diwali', name: 'Diwali automatic 5%', kind: 'automatic', code: null, discountType: 'percent', value: 5,
    minOrderPaise: 0, maxDiscountPaise: 50000, startsAt: '2026-10-15T00:00:00Z', endsAt: '2026-11-05T18:29:00Z', usageLimit: null,
    perCustomerLimit: null, usedCount: 3, isActive: false, stackable: true, showOnLanding: false, showOnHome: false, collectionIds: [],
  },
];

const AREAS: ServiceArea[] = [
  { id: 'sa-530001', pinCode: '530001', city: 'Visakhapatnam', chargePaise: 15000, isActive: true },
  { id: 'sa-530002', pinCode: '530002', city: 'Visakhapatnam', chargePaise: 15000, isActive: true },
  { id: 'sa-530003', pinCode: '530003', city: 'Visakhapatnam', chargePaise: 15000, isActive: true },
  { id: 'sa-530013', pinCode: '530013', city: 'Visakhapatnam', chargePaise: 15000, isActive: true },
  { id: 'sa-530016', pinCode: '530016', city: 'Visakhapatnam', chargePaise: 15000, isActive: true },
  { id: 'sa-530017', pinCode: '530017', city: 'Visakhapatnam', chargePaise: 15000, isActive: true },
  { id: 'sa-530045', pinCode: '530045', city: 'Visakhapatnam', chargePaise: 20000, isActive: false },
  { id: 'sa-531001', pinCode: '531001', city: 'Anakapalli', chargePaise: 25000, isActive: true },
  { id: 'sa-531002', pinCode: '531002', city: 'Anakapalli', chargePaise: 25000, isActive: true },
];

const RULES: DeliveryRules = {
  freeAbovePaise: null,
  notServiceableMessage:
    'We deliver only in Visakhapatnam and Anakapalli for now. You can still send a custom or bulk request and we will reply.',
};

export async function getPromotions(): Promise<Promotion[]> {
  return PROMOTIONS;
}

export async function getDeliverySetup(): Promise<{ areas: ServiceArea[]; rules: DeliveryRules }> {
  return { areas: [...AREAS].sort((a, b) => a.pinCode.localeCompare(b.pinCode)), rules: RULES };
}

/** Offers currently allowed on the landing or home page, for the content screen. */
export async function getDisplayableOffers(): Promise<{ value: string; label: string }[]> {
  return PROMOTIONS.filter((item) => item.isActive).map((item) => ({ value: item.id, label: item.name }));
}
