import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Enquiries' };

export default function AdminEnquiriesPage() {
  return (
    <PageStub
      title={'Enquiries'}
      description={'Contact form submissions.'}
      plan="Admin phase"
    />
  );
}
