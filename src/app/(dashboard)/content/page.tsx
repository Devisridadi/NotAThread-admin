import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Content' };

export default function AdminContentPage() {
  return (
    <PageStub
      title={'Content'}
      description={'Landing and customer home content.'}
      plan="Admin phase"
    />
  );
}
