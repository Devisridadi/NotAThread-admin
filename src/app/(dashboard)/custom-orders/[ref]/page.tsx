import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getRequest, RequestWorkspace } from '@/modules/requests';
import { todayInput } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { BackLink } from '@/shared/ui/back-link';
import { Page } from '@/shared/ui/page';
import { PreviewNotice } from '@/shared/ui/preview-notice';

type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const request = await getRequest(decodeURIComponent((await params).ref));
  return { title: request ? `Request ${request.ref}` : 'Request not found' };
}

export default async function AdminCustomOrderPage({ params }: Props) {
  const request = await getRequest(decodeURIComponent((await params).ref));
  if (!request) notFound();
  return (
    <Page title={`Request ${request.ref}`} back={<BackLink href={routes.section('custom-orders')}>Custom orders</BackLink>}>
      <PreviewNotice />
      <RequestWorkspace request={request} today={todayInput()} />
    </Page>
  );
}
