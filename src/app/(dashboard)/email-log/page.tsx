import type { Metadata } from 'next';
import { EmailLog, getEmailLog } from '@/modules/notifications';
import { Page } from '@/shared/ui/page';

export const metadata: Metadata = { title: 'Email log' };

export default async function AdminEmailLogPage() {
  const entries = await getEmailLog();
  return (
    <Page
      title="Email log"
      description="Every email the site sends and whether it arrived. Addresses are shortened and message bodies are not kept."
    >
      <EmailLog entries={entries} />
    </Page>
  );
}
