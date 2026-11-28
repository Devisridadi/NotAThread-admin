import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Inventory' };

export default function AdminInventoryPage() {
  return (
    <PageStub
      title={'Inventory'}
      description={'Stock levels and adjustments.'}
      plan="Admin phase"
    />
  );
}
