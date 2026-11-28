import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Custom orders' };

export default function AdminCustomOrdersPage() {
  return (
    <PageStub
      title={'Custom orders'}
      description={'Custom and bulk requests and quotations.'}
      plan="Admin phase"
    />
  );
}
