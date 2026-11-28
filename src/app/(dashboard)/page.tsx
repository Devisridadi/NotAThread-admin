import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Dashboard' };

export default function AdminDashboardPage() {
  return (
    <PageStub
      title={'Dashboard'}
      description={'Sales, order and payment summaries.'}
      plan="Admin phase"
    />
  );
}
