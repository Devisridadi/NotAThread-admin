/** Server components: the email delivery log. It keeps the outcome and a shortened address, never the message. */
import type { EmailLogEntry } from '@nat/contracts/notifications';
import { shopPaths } from '@nat/contracts/paths';
import { readAsAdmin } from '@/shared/lib/admin-server';

export type { EmailLogEntry };

/** The latest 200, newest first. */
export async function getEmailLog(): Promise<EmailLogEntry[]> {
  return (await readAsAdmin<EmailLogEntry[]>(`${shopPaths.admin.emailDeliveries}?pageSize=200`)).data;
}
