import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Products' };

export default function AdminProductsPage() {
  return (
    <PageStub
      title={'Products'}
      description={'Create, publish and archive products.'}
      plan="Admin phase"
    />
  );
}
