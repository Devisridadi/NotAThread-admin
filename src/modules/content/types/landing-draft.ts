import type { CustomiseStep } from '@nat/contracts/content/landing';

/*
 * Admin-only shapes for the landing page editor, not in @nat/contracts yet. Add them there (in backend)
 * before the content endpoints are built (ARCHITECTURE.md 0.12, rule 14). A saved picture will be a
 * file id from the files module instead of a URL.
 */

export interface PictureDraft {
  url: string;
  /** Read out to people who cannot see the picture. */
  alt: string;
  /** True when the picture is shown whole (a piece with a see-through background) instead of cropped. */
  cutout: boolean;
  /** Set when the picture was chosen on this computer and is not on the website. */
  fileName?: string;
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

/** Limits of the story section on the website. */
export const STORY_MIN_PICTURES = 6;
export const STORY_MAX_PICTURES = 12;
