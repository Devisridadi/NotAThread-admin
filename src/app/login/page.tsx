import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Admin sign in' };

export default function AdminLoginPage() {
  return (
    <PageStub
      title={'Admin sign in'}
      description={'Separate sign-in for the business admin.'}
      plan="Admin phase"
    />
  );
}
