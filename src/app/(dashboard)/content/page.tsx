import type { Metadata } from 'next';
import { getCollectionChoices, getProductChoices } from '@/modules/catalog';
import { ContentEditor, getContentDraft } from '@/modules/content';
import { getDisplayableOffers } from '@/modules/pricing';
import { getApprovedReviewChoices } from '@/modules/reviews';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Content' };

export default async function AdminContentPage() {
  const [draft, products, collections, offers, reviews] = await Promise.all([
    getContentDraft(),
    getProductChoices(),
    getCollectionChoices(),
    getDisplayableOffers(),
    getApprovedReviewChoices(),
  ]);
  return (
    <Page
      title="Content"
      description="Words and picks on the landing page and the signed-in customer home. Other pages use product, order and account data."
    >
      <PreviewNotice />
      <ContentEditor draft={draft} products={products} collections={collections} offers={offers} reviews={reviews} />
    </Page>
  );
}
