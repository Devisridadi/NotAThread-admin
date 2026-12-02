/** Server components: page content, business settings and enquiries, read from the API. */
import { DEFAULT_HOME, DEFAULT_LANDING } from '@nat/contracts/content/defaults';
import type { ContentEditorData, Enquiry, PictureRef, StoreSettings } from '@nat/contracts/content/site';
import { shopPaths } from '@nat/contracts/paths';
import { readAsAdmin } from '@/shared/lib/admin-server';
import type { ContentDraft } from '../types/content-draft';
import type { PictureDraft } from '../types/landing-draft';

export type { ContentDraft, Enquiry, StoreSettings };

/** The website's built-in pictures are copied to this app's `images/site`, for previews. */
const draftOf = (picture: PictureRef): PictureDraft => ({
  url: picture.url ?? (picture.path ? `/images/site/${picture.path}` : ''),
  alt: picture.alt,
  cutout: picture.cutout,
  fileId: picture.fileId,
  path: picture.path,
});

/** What is published now, or the website's own words and pictures. */
export async function getContentDraft(productPhotos: Record<string, PictureDraft>): Promise<{ draft: ContentDraft; reviewChoices: { value: string; label: string }[] }> {
  const { data } = await readAsAdmin<ContentEditorData>(shopPaths.admin.content);
  const landing = data.landing ?? DEFAULT_LANDING;
  const home = data.home ?? DEFAULT_HOME;
  const { pictures } = landing.customise;
  return {
    reviewChoices: data.reviewChoices,
    draft: {
      ...landing,
      ...home,
      landingReviewIds: data.landingReviewIds,
      productPhotos,
      customise: { ...landing.customise, pictures: { tall: draftOf(pictures.tall), round: draftOf(pictures.round), floating: draftOf(pictures.floating) } },
      story: {
        ...landing.story,
        portrait: draftOf(landing.story.portrait),
        pictures: landing.story.pictures.map((item) => ({ ...item, picture: draftOf(item.picture) })),
      },
      publishedAt: data.publishedAt,
    },
  };
}

/** The latest 100, newest first. */
export async function getEnquiries(): Promise<Enquiry[]> {
  return (await readAsAdmin<Enquiry[]>(`${shopPaths.admin.enquiries}?pageSize=100`)).data;
}

export async function getSettings(): Promise<StoreSettings> {
  return (await readAsAdmin<StoreSettings>(shopPaths.admin.siteSettings)).data;
}
