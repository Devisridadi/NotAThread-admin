import type { Metadata } from 'next';
import { EnquiryInbox, getEnquiries } from '@/modules/content';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

export const metadata: Metadata = { title: 'Enquiries' };

export default async function AdminEnquiriesPage() {
  const enquiries = await getEnquiries();
  return (
    <Page title="Enquiries" description="Messages from the website contact form.">
      <PreviewNotice />
      <EnquiryInbox enquiries={enquiries} />
    </Page>
  );
}
