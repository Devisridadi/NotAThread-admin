import type { CustomiseStep } from '@nat/contracts/content/landing';
import { STORY_MAX_PICTURES, STORY_MIN_PICTURES } from '@nat/contracts/content/site';

/** The editor's working copy of the landing pictures and steps. */

export interface PictureDraft {
  url: string;
  /** Read out to people who cannot see the picture. */
  alt: string;
  /** True when the picture is shown whole (a piece with a see-through background) instead of cropped. */
  cutout: boolean;
  /** Set when the picture was chosen on this computer and is not on the website yet. */
  fileName?: string;
  file?: File;
  /** An uploaded picture, or one that ships with the website. */
  fileId?: string | null;
  path?: string | null;
}

export interface StoryPicture {
  id: string;
  /** The caption under the picture; it also describes it. */
  title: string;
  picture: PictureDraft;
}

export interface StoryDraft {
  label: string;
  headline: [string, string];
  /** Paragraphs separated by an empty line. */
  text: string;
  portrait: PictureDraft;
  /** The first six are captioned in the grid the section ends on. */
  pictures: StoryPicture[];
}

export interface CustomiseStepDraft extends Omit<CustomiseStep, 'examples'> {
  /** Separated by commas. */
  examples: string;
}

export type CustomiseSlot = 'tall' | 'round' | 'floating';

export interface CustomiseDraft {
  pictures: Record<CustomiseSlot, PictureDraft>;
  steps: CustomiseStepDraft[];
  ctaLabel: string;
}

export { STORY_MAX_PICTURES, STORY_MIN_PICTURES };
