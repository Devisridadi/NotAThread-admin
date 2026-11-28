import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Customers' };

export default function AdminCustomersPage() {
  return (
    <PageStub
      title={'Customers'}
      description={'Customer search and detail.'}
      plan="Admin phase"
    />
  );
}
