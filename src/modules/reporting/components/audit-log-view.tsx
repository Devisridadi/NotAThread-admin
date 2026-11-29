'use client';

import { Boxes, IndianRupee, Layers, LogIn, Newspaper } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime, plural } from '@/shared/lib/format';
import { EmptyState } from '@/shared/ui/empty-state';
import { ListCard } from '@/shared/ui/list-card';
import { Records } from '@/shared/ui/records';
import { StageCards } from '@/shared/ui/stage-cards';
import type { AuditEntry } from '../services/reporting.service';

type Area = 'all' | 'signin' | 'sales' | 'stock' | 'website';
type Sort = 'newest' | 'oldest';

/** The start of an action name, such as "order" in "order.status_change", grouped into areas. */
const AREA_PREFIXES: Record<Exclude<Area, 'all'>, string[]> = {
  signin: ['auth'],
  sales: ['order', 'payment', 'refund', 'quotation'],
  stock: ['stock'],
  website: ['content', 'review'],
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

const inArea = (entry: AuditEntry, area: Area) =>
  area === 'all' || AREA_PREFIXES[area].some((prefix) => entry.action.startsWith(`${prefix}.`));

/** Read-only: audit records are never edited or deleted (ARCHITECTURE.md D14). */
export function AuditLogView({ entries }: { entries: AuditEntry[] }) {
  const [area, setArea] = useState<Area>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('newest');

  const count = (key: Area) => entries.filter((entry) => inArea(entry, key)).length;
  const failed = entries.filter((entry) => entry.action === 'auth.login_failed').length;
  const visible = entries
    .filter((entry) => {
      if (!inArea(entry, area)) return false;
      const q = query.trim().toLowerCase();
      return !q || `${entry.target} ${entry.reason ?? ''} ${ACTION_LABEL[entry.action] ?? entry.action}`.toLowerCase().includes(q);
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
        search={{ label: 'Search records', value: query, onChange: setQuery, placeholder: 'Order number, SKU or reason' }}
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
                    <span className={entry.action === 'auth.login_failed' ? 'font-semibold text-danger' : 'font-semibold'}>
                      {ACTION_LABEL[entry.action] ?? entry.action}
                    </span>
                    <p className="text-xs text-text-muted">{entry.actor}</p>
                  </>
                ),
              },
              { header: 'On', cell: (entry) => entry.target },
              { header: 'Reason', cell: (entry) => entry.reason ?? '—' },
              { header: 'From', cell: (entry) => <span className="font-mono text-xs">{entry.ip}</span> },
              { header: 'When', cell: (entry) => formatDateTime(entry.at) },
            ]}
          />
        )}
      </ListCard>
    </div>
  );
}
