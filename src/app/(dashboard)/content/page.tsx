import type { Metadata } from 'next';
import { getCollectionChoices, getProductChoices, getProductPhotos } from '@/modules/catalog';
import { ContentEditor, getContentDraft } from '@/modules/content';
import { getDisplayableOffers } from '@/modules/pricing';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Content' };

export default async function AdminContentPage() {
  const [products, photos, collections, offers] = await Promise.all([
    getProductChoices(),
    getProductPhotos(),
    getCollectionChoices(),
    getDisplayableOffers(),
  ]);
  const { draft, reviewChoices } = await getContentDraft(photos);
  return (
    <Page
      title="Content"
      description="Words and picks on the landing page and the signed-in customer home. Other pages use product, order and account data."
    >
      <ContentEditor draft={draft} products={products} collections={collections} offers={offers} reviews={reviewChoices} />
    </Page>
  );
}
