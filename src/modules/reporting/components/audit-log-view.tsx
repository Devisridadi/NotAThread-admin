'use client';

import { Boxes, IndianRupee, Layers, LogIn, Newspaper } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime, plural } from '@/shared/lib/format';
import { EmptyState } from '@/shared/ui/empty-state';
import { ListCard } from '@/shared/ui/list-card';
import { Records } from '@/shared/ui/records';
import { StageCards } from '@/shared/ui/stage-cards';
import { AUDIT_AREA_PREFIXES, type AuditArea, type AuditEntry } from '@nat/contracts/reporting';

type Area = 'all' | AuditArea;
type Sort = 'newest' | 'oldest';

/** Words for the actions that need better ones than their own name gives. */
const ACTION_LABEL: Record<string, string> = {
  'auth.login': 'Signed in',
  'auth.login_failed': 'Failed sign-in',
  'auth.admin.login': 'Admin signed in',
  'auth.admin.login_failed': 'Failed admin sign-in',
  'auth.admin.logout': 'Admin signed out',
  'order.status_changed': 'Changed order status',
  'order.delivery_charge_changed': 'Changed delivery charge',
  'inventory.adjusted': 'Adjusted stock',
  'content.published': 'Published content',
};

/** "payment.voided" reads as "Payment voided". */
const label = (action: string) => ACTION_LABEL[action] ?? action.replace(/[._]/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
const failedSignIn = (entry: AuditEntry) => entry.action.startsWith('auth.') && entry.action.includes('failed');

const inArea = (entry: AuditEntry, area: Area) => area === 'all' || AUDIT_AREA_PREFIXES[area].some((prefix) => entry.action.startsWith(`${prefix}.`));

/** Read-only: audit records are never edited or deleted (ARCHITECTURE.md D14). */
export function AuditLogView({ entries, total }: { entries: AuditEntry[]; total: number }) {
  const [area, setArea] = useState<Area>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('newest');

  const count = (key: Area) => entries.filter((entry) => inArea(entry, key)).length;
  const failed = entries.filter(failedSignIn).length;
  const visible = entries
    .filter((entry) => {
      if (!inArea(entry, area)) return false;
      const q = query.trim().toLowerCase();
      return !q || `${entry.target} ${entry.reason ?? ''} ${label(entry.action)}`.toLowerCase().includes(q);
    })
    .sort((a, b) => (sort === 'newest' ? b.at.localeCompare(a.at) : a.at.localeCompare(b.at)));

  return (
    <div className="flex flex-col gap-6">
      <StageCards<Area>
        label="Show records by area"
        value={area}
        onChange={setArea}
        options={[
          { value: 'all', label: 'Everything', hint: 'All records', icon: Layers, count: entries.length },
          {
            value: 'signin',
            label: 'Sign-ins',
            hint: failed ? plural(failed, 'failed attempt') : 'No failed attempts',
            icon: LogIn,
            count: count('signin'),
            alert: failed > 0,
          },
          { value: 'sales', label: 'Orders and money', hint: 'Orders, quotes, payments', icon: IndianRupee, count: count('sales') },
          { value: 'stock', label: 'Stock', hint: 'Adjustments', icon: Boxes, count: count('stock') },
          { value: 'website', label: 'Website', hint: 'Content and reviews', icon: Newspaper, count: count('website') },
        ]}
      />

      <ListCard
        label="Audit log"
        search={{ label: 'Search records', value: query, onChange: setQuery, placeholder: 'Order number, name or reason' }}
        sort={{
          value: sort,
          onChange: setSort,
          options: [
            { value: 'newest', label: 'Newest first' },
            { value: 'oldest', label: 'Oldest first' },
          ],
        }}
        summary={
          <>
            Showing <strong className="text-text">{plural(visible.length, 'record')}</strong>
            {total > entries.length && ` of the latest ${entries.length} (${total} in all)`}
          </>
        }
        onClear={
          query || area !== 'all'
            ? () => {
                setQuery('');
                setArea('all');
              }
            : undefined
        }
      >
        {visible.length === 0 ? (
          <EmptyState title="No records match">Try another card, or clear the search.</EmptyState>
        ) : (
          <Records
            caption="Audit log"
            rows={visible}
            rowKey={(entry) => entry.id}
            minWidth="52rem"
            columns={[
              {
                header: 'What',
                cell: (entry) => (
                  <>
                    <span className={failedSignIn(entry) ? 'font-semibold text-danger' : 'font-semibold'}>
                      {label(entry.action)}
                    </span>
                    <p className="text-xs text-text-muted">{entry.actor}</p>
                  </>
                ),
              },
              { header: 'On', cell: (entry) => entry.target },
              { header: 'Reason', cell: (entry) => entry.reason ?? '—' },
              { header: 'From', cell: (entry) => <span className="font-mono text-xs">{entry.source || '—'}</span> },
              { header: 'When', cell: (entry) => formatDateTime(entry.at) },
            ]}
          />
        )}
      </ListCard>
    </div>
  );
}
