'use client';

import type { CustomOrderStatus } from '@nat/contracts/enums';
import Link from 'next/link';
import { useState } from 'react';
import { formatDate, formatInr } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { EmptyState } from '@/shared/ui/empty-state';
import { FilterTabs } from '@/shared/ui/filter-tabs';
import { SelectField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { SearchBox } from '@/shared/ui/search-box';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Table, Td, Th } from '@/shared/ui/table';
import { KIND_LABEL, REQUEST_STATUS, type AdminRequest } from '../types/admin-request';

type Stage = 'todo' | 'waiting' | 'won' | 'closed' | 'all';

const STAGES: Record<Exclude<Stage, 'all'>, CustomOrderStatus[]> = {
  todo: ['submitted', 'under_review'],
  waiting: ['quoted'],
  won: ['accepted'],
  closed: ['rejected', 'expired', 'withdrawn'],
};

function quoteAmount(request: AdminRequest): string {
  const latest = request.latestQuotation;
  if (!latest) return 'Not quoted';
  return formatInr(latest.amountPaise - latest.discountPaise);
}

export function RequestList({ requests }: { requests: AdminRequest[] }) {
  const [stage, setStage] = useState<Stage>('todo');
  const [kind, setKind] = useState<'' | 'custom' | 'bulk'>('');
  const [query, setQuery] = useState('');

  const visible = requests.filter((request) => {
    if (stage !== 'all' && !STAGES[stage].includes(request.status)) return false;
    if (kind && request.kind !== kind) return false;
    const q = query.trim().toLowerCase();
    if (q && ![request.ref, request.customer.name, request.description].join(' ').toLowerCase().includes(q)) return false;
    return true;
  });
  const count = (key: Exclude<Stage, 'all'>) => requests.filter((item) => STAGES[key].includes(item.status)).length;

  return (
    <Panel flush>
      <div className="flex flex-col gap-4 border-b border-border p-5">
        <FilterTabs
          label="Request stage"
          value={stage}
          onChange={setStage}
          options={[
            { value: 'todo', label: 'Needs a reply', count: count('todo') },
            { value: 'waiting', label: 'Waiting on customer', count: count('waiting') },
            { value: 'won', label: 'Accepted', count: count('won') },
            { value: 'closed', label: 'Closed', count: count('closed') },
            { value: 'all', label: 'All', count: requests.length },
          ]}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <SearchBox label="Search" value={query} onChange={setQuery} placeholder="Request number, name or words" />
          <SelectField
            label="Kind"
            placeholder="Custom and bulk"
            value={kind}
            onChange={(event) => setKind(event.target.value as '' | 'custom' | 'bulk')}
            options={[
              { value: 'custom', label: 'Custom' },
              { value: 'bulk', label: 'Bulk' },
            ]}
          />
        </div>
      </div>
      {visible.length === 0 ? (
        <EmptyState title="No requests here">Try another tab or clear the search.</EmptyState>
      ) : (
        <Table caption="Custom and bulk requests" minWidth="54rem">
          <thead>
            <tr>
              <Th>Request</Th>
              <Th>Customer</Th>
              <Th>What they want</Th>
              <Th>Needed by</Th>
              <Th className="text-right">Quotation</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {visible.map((request) => (
              <tr key={request.id} className="hover:bg-surface-muted/30">
                <Td>
                  <Link href={routes.customOrder(request.ref)} className="font-semibold text-brand hover:underline">
                    {request.ref}
                  </Link>
                  <p className="text-xs text-text-muted">
                    {KIND_LABEL[request.kind]}
                    {request.kind === 'bulk' && ` · ${request.quantity} pieces`} · {formatDate(request.createdAt)}
                  </p>
                </Td>
                <Td>{request.customer.name}</Td>
                <Td>
                  <span className="line-clamp-2">{request.description}</span>
                  {request.collectionName && <p className="text-xs text-text-muted">{request.collectionName}</p>}
                </Td>
                <Td>{request.neededByDate ? formatDate(request.neededByDate) : 'Flexible'}</Td>
                <Td className="text-right tabular-nums">{quoteAmount(request)}</Td>
                <Td>
                  <StatusBadge tone={REQUEST_STATUS[request.status].tone}>{REQUEST_STATUS[request.status].label}</StatusBadge>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Panel>
  );
}

/** A small request table for a customer's page. */
export function RequestTable({ requests }: { requests: AdminRequest[] }) {
  if (requests.length === 0) return <EmptyState title="No custom or bulk requests" />;
  return (
    <Table caption="Custom and bulk requests" minWidth="32rem">
      <thead>
        <tr>
          <Th>Request</Th>
          <Th>Submitted</Th>
          <Th className="text-right">Quotation</Th>
          <Th>Status</Th>
        </tr>
      </thead>
      <tbody>
        {requests.map((request) => (
          <tr key={request.id}>
            <Td>
              <Link href={routes.customOrder(request.ref)} className="font-semibold text-brand hover:underline">
                {request.ref}
              </Link>
              <p className="text-xs text-text-muted">{KIND_LABEL[request.kind]}</p>
            </Td>
            <Td>{formatDate(request.createdAt)}</Td>
            <Td className="text-right tabular-nums">{quoteAmount(request)}</Td>
            <Td>
              <StatusBadge tone={REQUEST_STATUS[request.status].tone}>{REQUEST_STATUS[request.status].label}</StatusBadge>
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
