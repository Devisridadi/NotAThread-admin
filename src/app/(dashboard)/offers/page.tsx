import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Offers and promotions' };

export default function AdminOffersPage() {
  return (
    <PageStub
      title={'Offers and promotions'}
      description={'Coupons and automatic discounts.'}
      plan="Admin phase"
    />
  );
}
