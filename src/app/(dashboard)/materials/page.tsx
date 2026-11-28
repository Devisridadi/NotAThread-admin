import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Materials' };

export default function AdminMaterialsPage() {
  return (
    <PageStub
      title={'Materials'}
      description={'Materials register and usage.'}
      plan="Admin phase"
    />
  );
}
