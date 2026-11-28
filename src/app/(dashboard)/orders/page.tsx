import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Orders' };

export default function AdminOrdersPage() {
  return (
    <PageStub
      title={'Orders'}
      description={'Regular orders and status updates.'}
      plan="Admin phase"
    />
  );
}
