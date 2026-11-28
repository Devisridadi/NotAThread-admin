import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Delivery' };

export default function AdminDeliveryPage() {
  return (
    <PageStub
      title={'Delivery'}
      description={'Service areas and charges.'}
      plan="Admin phase"
    />
  );
}
