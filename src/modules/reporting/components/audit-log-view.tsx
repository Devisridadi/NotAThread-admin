'use client';

import { useState } from 'react';
import { formatDateTime } from '@/shared/lib/format';
import { EmptyState } from '@/shared/ui/empty-state';
import { SelectField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { SearchBox } from '@/shared/ui/search-box';
import { Table, Td, Th } from '@/shared/ui/table';
import type { AuditEntry } from '../services/reporting.service';

const AREAS: Record<string, string> = {
  auth: 'Sign-in',
  order: 'Orders',
  payment: 'Payments',
  refund: 'Refunds',
  stock: 'Stock',
  quotation: 'Quotations',
  review: 'Reviews',
  content: 'Content',
};

const ACTION_LABEL: Record<string, string> = {
  'auth.login': 'Signed in',
  'auth.login_failed': 'Failed sign-in',
  'content.publish': 'Published content',
  'order.status_change': 'Changed order status',
  'order.delivery_charge': 'Changed delivery charge',
  'stock.adjust': 'Adjusted stock',
  'payment.record': 'Recorded payment',
  'quotation.send': 'Sent quotation',
  'review.hide': 'Hid review',
  'refund.record': 'Recorded refund',
};

/** Read-only: audit records are never edited or deleted (ARCHITECTURE.md D14). */
export function AuditLogView({ entries }: { entries: AuditEntry[] }) {
  const [area, setArea] = useState('');
  const [query, setQuery] = useState('');

  const visible = entries.filter((entry) => {
    if (area && !entry.action.startsWith(`${area}.`)) return false;
    const q = query.trim().toLowerCase();
    return !q || `${entry.target} ${entry.reason ?? ''} ${entry.action}`.toLowerCase().includes(q);
  });

  return (
    <Panel flush>
      <div className="grid gap-3 border-b border-border p-5 sm:grid-cols-2">
        <SearchBox label="Search" value={query} onChange={setQuery} placeholder="Order number, SKU or reason" />
        <SelectField
          label="Area"
          placeholder="Everything"
          value={area}
          onChange={(event) => setArea(event.target.value)}
          options={Object.entries(AREAS).map(([value, label]) => ({ value, label }))}
        />
      </div>
      {visible.length === 0 ? (
        <EmptyState title="No records match" />
      ) : (
        <Table caption="Audit log" minWidth="52rem">
          <thead>
            <tr>
              <Th>When</Th>
              <Th>What</Th>
              <Th>On</Th>
              <Th>Reason</Th>
              <Th>From</Th>
            </tr>
          </thead>
          <tbody>
            {visible.map((entry) => (
              <tr key={entry.id}>
                <Td className="whitespace-nowrap">{formatDateTime(entry.at)}</Td>
                <Td>
                  <span className={entry.action === 'auth.login_failed' ? 'font-semibold text-danger' : 'font-semibold'}>
                    {ACTION_LABEL[entry.action] ?? entry.action}
                  </span>
                  <p className="text-xs text-text-muted">{entry.actor}</p>
                </Td>
                <Td>{entry.target}</Td>
                <Td>{entry.reason ?? '—'}</Td>
                <Td className="font-mono text-xs">{entry.ip}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Panel>
  );
}
