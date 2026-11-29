import type { Metadata } from 'next';
import { getCollectionChoices } from '@/modules/catalog';
import { getPromotions, OfferManager } from '@/modules/pricing';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Offers' };

export default async function AdminOffersPage() {
  const [promotions, collections] = await Promise.all([getPromotions(), getCollectionChoices()]);
  return (
    <Page
      title="Offers"
      description="Coupons, automatic, first-order, festival and free-delivery offers. The server checks who qualifies and works out the discount."
    >
      <PreviewNotice />
      <OfferManager promotions={promotions} collections={collections} />
    </Page>
  );
}
