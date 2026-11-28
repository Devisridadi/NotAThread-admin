import type { Metadata } from 'next';
import { PageStub } from '@/shared/layout/page-stub';

export const metadata: Metadata = { title: 'Audit logs' };

export default function AdminAuditLogsPage() {
  return (
    <PageStub
      title={'Audit logs'}
      description={'History of sensitive actions.'}
      plan="Admin phase"
    />
  );
}
