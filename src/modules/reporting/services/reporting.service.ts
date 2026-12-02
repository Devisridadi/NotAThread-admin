/** Server components: report figures and the audit trail, read from the API's reporting views. */
import { shopPaths } from '@nat/contracts/paths';
import type { Attention, AuditEntry, CustomerTotals, ReportSummary } from '@nat/contracts/reporting';
import { readAsAdmin } from '@/shared/lib/admin-server';

export type { AuditEntry };

export async function getReportSummary(query: { from?: string; to?: string; type?: string } = {}): Promise<ReportSummary> {
  const search = new URLSearchParams(Object.entries(query).filter((entry): entry is [string, string] => Boolean(entry[1]))).toString();
  return (await readAsAdmin<ReportSummary>(`${shopPaths.admin.reports.summary}${search ? `?${search}` : ''}`)).data;
}

export async function getAttention(): Promise<Attention> {
  return (await readAsAdmin<Attention>(shopPaths.admin.reports.attention)).data;
}

export async function getCustomerTotals(): Promise<CustomerTotals[]> {
  return (await readAsAdmin<CustomerTotals[]>(shopPaths.admin.reports.customers)).data;
}

/** The latest 200 records, newest first. */
export async function getAuditLog(): Promise<{ entries: AuditEntry[]; total: number }> {
  const answer = await readAsAdmin<AuditEntry[]>(`${shopPaths.admin.auditLogs}?pageSize=200`);
  return { entries: answer.data, total: answer.pagination?.totalItems ?? answer.data.length };
}
