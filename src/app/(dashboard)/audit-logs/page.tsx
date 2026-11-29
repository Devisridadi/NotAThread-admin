import type { Metadata } from 'next';
import { AuditLogView, getAuditLog } from '@/modules/reporting';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Audit logs' };

export default async function AdminAuditLogsPage() {
  const entries = await getAuditLog();
  return (
    <Page
      title="Audit logs"
      description="Every sign-in, admin change, payment, refund and stock adjustment, with its reason. Records cannot be edited or deleted."
    >
      <PreviewNotice>Sample records. The real log is written by the server.</PreviewNotice>
      <AuditLogView entries={entries} />
    </Page>
  );
}
