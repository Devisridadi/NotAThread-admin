import type { Metadata } from 'next';
import { AuditLogView, getAuditLog } from '@/modules/reporting';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Audit logs' };

export default async function AdminAuditLogsPage() {
  const { entries, total } = await getAuditLog();
  return (
    <Page
      title="Audit logs"
      description="Every sign-in, admin change, payment, refund and stock adjustment, with its reason. Records cannot be edited or deleted."
    >
      <AuditLogView entries={entries} total={total} />
    </Page>
  );
}
