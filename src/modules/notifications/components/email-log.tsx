'use client';

import { useState } from 'react';
import { formatDateTime } from '@/shared/lib/format';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { FilterTabs } from '@/shared/ui/filter-tabs';
import { Flash, useFlash } from '@/shared/ui/flash';
import { Panel } from '@/shared/ui/panel';
import { SearchBox } from '@/shared/ui/search-box';
import { StatusBadge, type BadgeTone } from '@/shared/ui/status-badge';
import { Table, Td, Th } from '@/shared/ui/table';
import type { EmailLogEntry } from '../services/notifications.service';

const STATUS: Record<EmailLogEntry['status'], { label: string; tone: BadgeTone }> = {
  queued: { label: 'Waiting', tone: 'info' },
  sent: { label: 'Sent', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  bounced: { label: 'Bounced', tone: 'warning' },
};

export function EmailLog({ entries: initial }: { entries: EmailLogEntry[] }) {
  const [entries, setEntries] = useState(initial);
  const [tab, setTab] = useState<'all' | 'problems' | 'queued'>('all');
  const [query, setQuery] = useState('');
  const [flash, showFlash] = useFlash();

  const problem = (item: EmailLogEntry) => item.status === 'failed' || item.status === 'bounced';
  const visible = entries.filter((item) => {
    if (tab === 'problems' && !problem(item)) return false;
    if (tab === 'queued' && item.status !== 'queued') return false;
    const q = query.trim().toLowerCase();
    return !q || `${item.subject} ${item.relatedRef ?? ''} ${item.template}`.toLowerCase().includes(q);
  });

  return (
    <Panel flush>
      <div className="flex flex-col gap-4 border-b border-border p-5 md:flex-row md:items-end md:justify-between">
        <SearchBox label="Search emails" value={query} onChange={setQuery} placeholder="Subject or order number" className="md:w-80" />
        <FilterTabs
          label="Email outcome"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'all', label: 'All', count: entries.length },
            { value: 'problems', label: 'Problems', count: entries.filter(problem).length },
            { value: 'queued', label: 'Waiting', count: entries.filter((item) => item.status === 'queued').length },
          ]}
        />
      </div>
      <div className="px-5 pt-3">
        <Flash message={flash} />
      </div>
      {visible.length === 0 ? (
        <EmptyState title="No emails here" />
      ) : (
        <Table caption="Email delivery log" minWidth="52rem">
          <thead>
            <tr>
              <Th>When</Th>
              <Th>Email</Th>
              <Th>To</Th>
              <Th>Outcome</Th>
              <Th>
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => (
              <tr key={item.id}>
                <Td className="whitespace-nowrap">{formatDateTime(item.at)}</Td>
                <Td>
                  <span className="font-semibold">{item.subject}</span>
                  <p className="font-mono text-xs text-text-muted">{item.template}</p>
                  {item.error && <p className="mt-1 text-xs text-danger">{item.error}</p>}
                </Td>
                <Td className="font-mono text-xs">{item.to}</Td>
                <Td>
                  <StatusBadge tone={STATUS[item.status].tone}>{STATUS[item.status].label}</StatusBadge>
                  <p className="mt-1 text-xs text-text-muted">
                    {item.attempts} {item.attempts === 1 ? 'try' : 'tries'}
                  </p>
                </Td>
                <Td className="text-right">
                  {item.status === 'failed' && (
                    <button
                      type="button"
                      className={buttonClass('secondary')}
                      onClick={() => {
                        setEntries((list) => list.map((row) => (row.id === item.id ? { ...row, status: 'queued', error: null } : row)));
                        showFlash(`“${item.subject}” queued to send again`);
                      }}
                    >
                      Send again<span className="sr-only">: {item.subject}</span>
                    </button>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Panel>
  );
}
