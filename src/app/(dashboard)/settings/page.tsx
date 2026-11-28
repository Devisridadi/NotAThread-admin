import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Settings' };

export default function AdminSettingsPage() {
  return (
    <PageStub
      title={'Settings'}
      description={'Contact details and site settings.'}
      plan="Admin phase"
    />
  );
}
