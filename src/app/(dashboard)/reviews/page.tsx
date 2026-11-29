import type { Metadata } from 'next';
import { getReviews, ReviewModeration } from '@/modules/reviews';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Reviews' };

export default async function AdminReviewsPage() {
  const reviews = await getReviews();
  return (
    <Page
      title="Reviews"
      description="Approve, reject or hide customer reviews. Only approved reviews are public, and you choose which ones to feature."
    >
      <PreviewNotice />
      <ReviewModeration reviews={reviews} />
    </Page>
  );
}
