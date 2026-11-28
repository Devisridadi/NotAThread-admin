import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Collections' };

export default function AdminCollectionsPage() {
  return (
    <PageStub
      title={'Collections'}
      description={'Collections and subcategories.'}
      plan="Admin phase"
    />
  );
}
