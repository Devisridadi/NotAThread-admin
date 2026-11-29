'use client';

import { Clock, Mail, MailCheck, MailWarning } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime, plural } from '@/shared/lib/format';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { Flash, useFlash } from '@/shared/ui/flash';
import { ListCard } from '@/shared/ui/list-card';
import { Records } from '@/shared/ui/records';
import { StageCards } from '@/shared/ui/stage-cards';
import { StatusBadge, type BadgeTone } from '@/shared/ui/status-badge';
import type { EmailLogEntry } from '../services/notifications.service';

const STATUS: Record<EmailLogEntry['status'], { label: string; tone: BadgeTone }> = {
  queued: { label: 'Waiting', tone: 'info' },
  sent: { label: 'Sent', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  bounced: { label: 'Bounced', tone: 'warning' },
};

type Filter = 'all' | 'problems' | 'queued' | 'sent';

const problem = (item: EmailLogEntry) => item.status === 'failed' || item.status === 'bounced';
const matches = (item: EmailLogEntry, filter: Filter) =>
  filter === 'all' || (filter === 'problems' ? problem(item) : item.status === filter);

export function EmailLog({ entries: initial }: { entries: EmailLogEntry[] }) {
  const [entries, setEntries] = useState(initial);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [flash, showFlash] = useFlash();

  const count = (key: Filter) => entries.filter((item) => matches(item, key)).length;
  const visible = entries.filter((item) => {
    if (!matches(item, filter)) return false;
    const q = query.trim().toLowerCase();
    return !q || `${item.subject} ${item.relatedRef ?? ''} ${item.template}`.toLowerCase().includes(q);
  });

  return (
    <div className="flex flex-col gap-6">
      <StageCards<Filter>
        label="Show emails by outcome"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All emails', hint: 'Everything the site sent', icon: Mail, count: entries.length },
          {
            value: 'problems',
            label: 'Problems',
            hint: 'Did not arrive',
            icon: MailWarning,
            count: count('problems'),
            alert: count('problems') > 0,
          },
          { value: 'queued', label: 'Waiting', hint: 'About to be sent', icon: Clock, count: count('queued') },
          { value: 'sent', label: 'Sent', hint: 'Delivered to the mail server', icon: MailCheck, count: count('sent') },
        ]}
      />
      <Flash message={flash} />
      <ListCard
        label="Email log"
        search={{ label: 'Search emails', value: query, onChange: setQuery, placeholder: 'Subject or order number' }}
        summary={
          <>
            Showing <strong className="text-text">{plural(visible.length, 'email')}</strong>
          </>
        }
        onClear={
          query || filter !== 'all'
            ? () => {
                setQuery('');
                setFilter('all');
              }
            : undefined
        }
      >
        {visible.length === 0 ? (
          <EmptyState title="No emails here">Try another card, or clear the search.</EmptyState>
        ) : (
          <Records
            caption="Email delivery log"
            rows={visible}
            rowKey={(item) => item.id}
            minWidth="52rem"
            columns={[
              {
                header: 'Email',
                cell: (item) => (
                  <>
                    <span className="font-semibold">{item.subject}</span>
                    <p className="font-mono text-xs text-text-muted">{item.template}</p>
                    {item.error && <p className="mt-1 text-xs text-danger">{item.error}</p>}
                  </>
                ),
              },
              { header: 'To', cell: (item) => <span className="font-mono text-xs">{item.to}</span> },
              {
                header: 'Outcome',
                cell: (item) => (
                  <>
                    <StatusBadge tone={STATUS[item.status].tone}>{STATUS[item.status].label}</StatusBadge>
                    <p className="mt-1 text-xs text-text-muted">{plural(item.attempts, 'try', 'tries')}</p>
                  </>
                ),
              },
              { header: 'When', cell: (item) => formatDateTime(item.at) },
              {
                header: 'Resend',
                action: true,
                cell: (item) =>
                  item.status === 'failed' ? (
                    <button
                      type="button"
                      className={buttonClass('secondary', 'whitespace-nowrap')}
                      onClick={() => {
                        setEntries((list) => list.map((row) => (row.id === item.id ? { ...row, status: 'queued', error: null } : row)));
                        showFlash(`“${item.subject}” queued to send again`);
                      }}
                    >
                      Send again<span className="sr-only">: {item.subject}</span>
                    </button>
                  ) : null,
              },
            ]}
          />
        )}
      </ListCard>
    </div>
  );
}
