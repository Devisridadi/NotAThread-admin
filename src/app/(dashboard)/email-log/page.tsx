import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Email log' };

export default function AdminEmailLogPage() {
  return (
    <PageStub
      title={'Email log'}
      description={'Email delivery outcomes.'}
      plan="Admin phase"
    />
  );
}
