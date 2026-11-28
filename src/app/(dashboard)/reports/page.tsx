import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Reports' };

export default function AdminReportsPage() {
  return (
    <PageStub
      title={'Reports'}
      description={'Sales and payment reports.'}
      plan="Admin phase"
    />
  );
}
