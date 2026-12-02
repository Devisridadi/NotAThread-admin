/** The content editor's working copy. The saved shapes are in the contracts (content/site). */
import type { LandingSectionKey, SectionHeading } from '@nat/contracts/content/landing';
import type { HomeSaved, LandingSaved } from '@nat/contracts/content/site';
import type { IsoDateTime } from '@nat/contracts/entities';
import type { CustomiseDraft, PictureDraft, StoryDraft } from './landing-draft';

export interface ContentDraft {
  hero: LandingSaved['hero'];
  headings: Record<LandingSectionKey, SectionHeading>;
  home: HomeSaved['home'];
  homePromo: HomeSaved['homePromo'];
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
