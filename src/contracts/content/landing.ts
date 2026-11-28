import type { FileRef, IsoDateTime, Uuid } from '../entities';

export interface LinkContent {
  label: string;
  href: string;
}

export interface HeroContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryCta: LinkContent;
  secondaryCta: LinkContent | null;
  image: FileRef | null;
}

export interface HeroHighlight {
  icon: 'hand' | 'gem' | 'truck';
  label: string;
}

/** A piece of scenery and where it sits on the backdrop artwork, in artwork pixels (centre and size). */
export interface HeroScenery {
  image: FileRef;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LandingHeroContent {
  /** The brand logo, used as the page heading. Its alt text is the brand name. */
  logo: FileRef;
  tagline: string;
  cta: LinkContent;
  scrollCue: LinkContent;
  highlights: HeroHighlight[];
  /** Full artwork, 1672 by 941 or the same shape. */
  backdrop: FileRef;
  /** The planet horizon, added on tall screens where the artwork crops it away. */
  horizon: FileRef;
  /** Transparent cut-outs that travel around the heading, in orbit order. */
  orbiters: FileRef[];
  scenery: HeroScenery[];
}

export interface Offer {
  id: Uuid;
  title: string;
  description: string;
  code: string | null;
  endsAt: IsoDateTime | null;
}

export interface ProcessStep {
  title: string;
  body: string;
}

export interface StoryContent {
  eyebrow: string;
  title: string;
  paragraphs: string[];
  highlights: ProcessStep[];
  image: FileRef | null;
}

export interface LandingContent {
  hero: LandingHeroContent;
  offers: Offer[];
  processSteps: ProcessStep[];
  story: StoryContent;
}

/** Edited by the admin in site_settings. A null value means "not configured yet". */
export interface SiteSettings {
  whatsappE164: string | null;
  phoneE164: string | null;
  email: string | null;
  instagramUrl: string | null;
  serviceAreas: string[];
}

export interface FeaturedReview {
  id: Uuid;
  userDisplayName: string;
  productName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  body: string;
}
