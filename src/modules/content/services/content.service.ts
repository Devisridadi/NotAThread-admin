import type { LandingSectionKey, SectionHeading, SiteSettings } from '@nat/contracts/content/landing';
import type { IsoDateTime } from '@nat/contracts/entities';
import type { CustomiseDraft, PictureDraft, StoryDraft } from '../types/landing-draft';
import { CUSTOMISE, PRODUCT_PHOTOS, STORY } from './landing-pictures';

/*
 * SAMPLE DATA. Texts copy what the customer site shows today (web content.service and landing-sections).
 * Replace with GET/PUT /admin/content and /admin/settings once the API exists.
 * These admin-only shapes are not in @nat/contracts yet; add them there before the endpoints are built.
 */

export interface HeroDraft {
  tagline: string;
  ctaLabel: string;
  highlights: [string, string, string];
}

export interface HomeDraft {
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
}

export interface PromoBanner {
  isActive: boolean;
  title: string;
  body: string;
  linkLabel: string;
  linkHref: string;
}

export interface ContentDraft {
  hero: HeroDraft;
  headings: Record<LandingSectionKey, SectionHeading>;
  home: HomeDraft;
  homePromo: PromoBanner;
  landingProductIds: string[];
  landingCollectionIds: string[];
  landingOfferIds: string[];
  landingReviewIds: string[];
  homeProductIds: string[];
  homeOfferIds: string[];
  /** Main photo of each product, by product id. */
  productPhotos: Record<string, PictureDraft>;
  customise: CustomiseDraft;
  story: StoryDraft;
  publishedAt: IsoDateTime | null;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phoneE164: string | null;
  subject: string;
  message: string;
  createdAt: IsoDateTime;
  status: 'new' | 'replied' | 'closed';
  notes: { id: string; at: IsoDateTime; body: string }[];
}

export interface StoreSettings extends SiteSettings {
  adminNotifyEmail: string | null;
  alerts: { newOrder: boolean; newRequest: boolean; contactForm: boolean; lowStock: boolean };
  showStockNumbers: boolean;
  lowStockDefault: number;
}

const CONTENT: ContentDraft = {
  hero: {
    tagline: 'Not Just a Thread, It’s Your Story.',
    ctaLabel: 'Explore Collections',
    highlights: ['Handmade with Care', 'Premium Quality', 'Local Delivery'],
  },
  headings: {
    collections: {
      eyebrow: 'Our collections',
      title: 'Five worlds, one thread',
      intro: 'Choose where to begin. Every collection can be made around your colours, names and memories.',
    },
    featured: { eyebrow: 'Sample products and prices', title: 'Featured pieces', intro: null },
    customise: {
      eyebrow: 'Made around you',
      title: 'Customise your own',
      intro: 'Send us your idea and a reference photograph. We review it and send you a quotation to accept or decline.',
    },
    process: { eyebrow: 'How it works', title: 'Two paths to your piece', intro: null },
    gallery: {
      eyebrow: 'Customer creations',
      title: 'Pieces that found a home',
      intro: 'Preview only. These are sample pictures until real customer photographs are added.',
    },
    offers: { eyebrow: 'Samples', title: 'Offers and highlights', intro: null },
    bulk: {
      eyebrow: 'Bulk and event orders',
      title: 'Many pieces, one story',
      intro: 'Tell us the occasion, quantity and date. We reply with a bulk quotation.',
    },
    reviews: { eyebrow: 'Sample reviews', title: 'What customers say', intro: null },
    contact: { eyebrow: 'Get in touch', title: 'Talk to us', intro: null },
  },
  home: {
    eyebrow: 'Welcome back',
    title: 'Pick up where you left off',
    subtitle: 'Browse handmade pieces, follow your requests and manage your account.',
    primaryCtaLabel: 'Continue shopping',
    secondaryCtaLabel: 'My orders',
  },
  homePromo: {
    isActive: false,
    title: '',
    body: '',
    linkLabel: '',
    linkHref: '',
  },
  landingProductIds: ['prd-biscuit-rug', 'prd-couple-monogram-wedding-piece', 'prd-golden-soul-pet-portrait', 'prd-panda-spectacle-holder'],
  landingCollectionIds: ['col-wedding', 'col-custom-frames', 'col-pet-portraits', 'col-mini-crafts', 'col-custom-rugs'],
  landingOfferIds: ['promo-welcome'],
  landingReviewIds: ['rev-4'],
  homeProductIds: ['prd-biscuit-rug', 'prd-panda-spectacle-holder'],
  homeOfferIds: ['promo-welcome', 'promo-sample500'],
  productPhotos: PRODUCT_PHOTOS,
  customise: CUSTOMISE,
  story: STORY,
  publishedAt: '2026-11-28T18:00:00Z',
};

const ENQUIRIES: Enquiry[] = [
  {
    id: 'enq-4', name: 'Sample visitor A', email: 'visitor.a@example.com', phoneE164: null, subject: 'Do you deliver to Vizianagaram?',
    message: 'Sample message. I would like a rug delivered to Vizianagaram. Is that possible?', createdAt: '2026-11-28T16:40:00Z',
    status: 'new', notes: [],
  },
  {
    id: 'enq-3', name: 'Sample visitor B', email: 'visitor.b@example.com', phoneE164: '+919000000011', subject: 'Corporate gifting',
    message: 'Sample message. We need around 60 small pieces for a company event in January.', createdAt: '2026-11-27T09:15:00Z',
    status: 'new', notes: [],
  },
  {
    id: 'enq-2', name: 'Sample visitor C', email: 'visitor.c@example.com', phoneE164: null, subject: 'Care instructions',
    message: 'Sample message. How should I clean a tufted rug?', createdAt: '2026-11-22T12:00:00Z',
    status: 'replied', notes: [{ id: 'enq-2-n', at: '2026-11-22T14:00:00Z', body: 'Replied by email with the care guide.' }],
  },
  {
    id: 'enq-1', name: 'Sample visitor D', email: 'visitor.d@example.com', phoneE164: null, subject: 'Workshop?',
    message: 'Sample message. Do you run tufting workshops?', createdAt: '2026-11-10T07:30:00Z',
    status: 'closed', notes: [],
  },
];

/** Contact details stay empty until the owner confirms them; the old site's details were placeholders. */
const SETTINGS: StoreSettings = {
  whatsappE164: null,
  phoneE164: null,
  email: null,
  instagramUrl: null,
  serviceAreas: ['Visakhapatnam', 'Anakapalli'],
  adminNotifyEmail: null,
  alerts: { newOrder: true, newRequest: true, contactForm: true, lowStock: false },
  showStockNumbers: false,
  lowStockDefault: 3,
};

export async function getContentDraft(): Promise<ContentDraft> {
  return CONTENT;
}

export async function getEnquiries(): Promise<Enquiry[]> {
  return ENQUIRIES;
}

export async function getSettings(): Promise<StoreSettings> {
  return SETTINGS;
}

export async function getEnquiryCounts(): Promise<{ open: number }> {
  return { open: ENQUIRIES.filter((item) => item.status === 'new').length };
}
