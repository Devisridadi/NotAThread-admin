/** Publishing from the browser: new pictures are uploaded first, then everything is saved at once. */
import type { ContentEditorData, PictureRef } from '@nat/contracts/content/site';
import { publishContentSchema } from '@nat/contracts/content/site';
import { shopPaths } from '@nat/contracts/paths';
import { adminRequest, ApiError, uploadPicture } from '@/shared/lib/admin-client';
import type { ContentDraft } from '../types/content-draft';
import type { PictureDraft } from '../types/landing-draft';

/** Each chosen file is sent once, even if publishing has to be tried again. */
const sent = new WeakMap<File, { fileId: string; url: string }>();

async function upload(picture: PictureDraft): Promise<PictureDraft> {
  if (!picture.file) return picture;
  const done = sent.get(picture.file) ?? (await uploadPicture(picture.file, 'content'));
  sent.set(picture.file, done);
  return { url: done.url, alt: picture.alt, cutout: picture.cutout, fileId: done.fileId, path: null };
}

const refOf = (picture: PictureDraft): PictureRef => ({ fileId: picture.fileId ?? null, path: picture.path ?? null, alt: picture.alt, cutout: picture.cutout });

export async function publishContent(draft: ContentDraft, live: ContentDraft): Promise<ContentDraft> {
  const tall = await upload(draft.customise.pictures.tall);
  const round = await upload(draft.customise.pictures.round);
  const floating = await upload(draft.customise.pictures.floating);
  const portrait = await upload(draft.story.portrait);
  const pictures = [];
  for (const item of draft.story.pictures) pictures.push({ ...item, picture: await upload(item.picture) });

  const productPhotos = { ...draft.productPhotos };
  const changed: Record<string, { fileId: string; alt: string }> = {};
  for (const [id, picture] of Object.entries(draft.productPhotos)) {
    const before = live.productPhotos[id];
    if (!picture.file && before?.fileId === picture.fileId && before?.alt === picture.alt) continue;
    const ready = await upload(picture);
    productPhotos[id] = ready;
    if (ready.fileId) changed[id] = { fileId: ready.fileId, alt: ready.alt };
  }

  const body = {
    landing: {
      hero: draft.hero,
      headings: draft.headings,
      customise: { ...draft.customise, pictures: { tall: refOf(tall), round: refOf(round), floating: refOf(floating) } },
      story: { ...draft.story, portrait: refOf(portrait), pictures: pictures.map((item) => ({ ...item, picture: refOf(item.picture) })) },
      landingProductIds: draft.landingProductIds,
      landingCollectionIds: draft.landingCollectionIds,
      landingOfferIds: draft.landingOfferIds,
    },
    home: { home: draft.home, homePromo: draft.homePromo, homeProductIds: draft.homeProductIds, homeOfferIds: draft.homeOfferIds },
    landingReviewIds: draft.landingReviewIds,
    productPhotos: changed,
  };
  const checked = publishContentSchema.safeParse(body);
  if (!checked.success) throw new ApiError(400, 'VALIDATION_ERROR', checked.error.issues[0]?.message ?? 'Check the highlighted details.');
  const saved = await adminRequest<ContentEditorData>(shopPaths.admin.content, { method: 'PUT', body });
  return {
    ...draft,
    customise: { ...draft.customise, pictures: { tall, round, floating } },
    story: { ...draft.story, portrait, pictures },
    productPhotos,
    publishedAt: saved.publishedAt,
  };
}
