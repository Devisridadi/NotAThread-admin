import type { Metadata } from 'next';
import { getSettings, SettingsForm } from '@/modules/content';
import { AdminAccount } from '@/modules/identity';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Settings' };

export default async function AdminSettingsPage() {
  const settings = await getSettings();
  return (
    <Page title="Settings" description="Contact details shown on the site, alert emails, shop options and your admin account." narrow>
      <PreviewNotice />
      <SettingsForm settings={settings} />
      <AdminAccount />
    </Page>
  );
}
