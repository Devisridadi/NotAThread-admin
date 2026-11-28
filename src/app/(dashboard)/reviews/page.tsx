import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Reviews' };

export default function AdminReviewsPage() {
  return (
    <PageStub
      title={'Reviews'}
      description={'Moderation and featuring.'}
      plan="Admin phase"
    />
  );
}
