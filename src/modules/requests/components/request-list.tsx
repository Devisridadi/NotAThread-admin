'use client';

import { CircleCheck, Hourglass, Layers, MessageSquare, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { age, formatDate, formatInr, plural } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { SelectField } from '@/shared/ui/form-field';
import { ListCard } from '@/shared/ui/list-card';
import { Records } from '@/shared/ui/records';
import { StageCards } from '@/shared/ui/stage-cards';
import { StatusBadge } from '@/shared/ui/status-badge';
import {
  KIND_LABEL,
  neededByText,
  nextStep,
  quotedPaise,
  REQUEST_STAGES,
  REQUEST_STATUS,
  type AdminRequest,
  type RequestStage,
} from '../types/admin-request';

type Stage = RequestStage | 'all';
type Sort = 'needed' | 'newest' | 'oldest';

const STAGE_ICON = { todo: MessageSquare, waiting: Hourglass, won: CircleCheck, closed: XCircle } as const;

function quoteAmount(request: AdminRequest): string {
  const amount = quotedPaise(request);
  return amount === null ? 'Not quoted' : formatInr(amount);
}

/** `today` is the date in India, from the server, so both sides agree on ages and due dates. */
export function RequestList({ requests, today }: { requests: AdminRequest[]; today: string }) {
  const [stage, setStage] = useState<Stage>('todo');
  const [kind, setKind] = useState<'' | 'custom' | 'bulk'>('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('needed');

  const inStage = (request: AdminRequest, key: Stage) => key === 'all' || REQUEST_STAGES[key].statuses.includes(request.status);
  const count = (key: Stage) => requests.filter((request) => inStage(request, key)).length;

  const visible = requests
    .filter((request) => {
      if (!inStage(request, stage)) return false;
      if (kind && request.kind !== kind) return false;
      const q = query.trim().toLowerCase();
      return !q || [request.ref, request.customer.name, request.description].join(' ').toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sort === 'newest') return b.createdAt.localeCompare(a.createdAt);
      if (sort === 'oldest') return a.createdAt.localeCompare(b.createdAt);
      // Dated requests first, soonest at the top; flexible ones follow, newest first.
      const left = a.neededByDate ?? '9999';
      const right = b.neededByDate ?? '9999';
      return left.localeCompare(right) || b.createdAt.localeCompare(a.createdAt);
    });

  const filtered = Boolean(query || kind) || stage !== 'todo';

  return (
    <div className="flex flex-col gap-6">
      <StageCards<Stage>
        label="Show requests by stage"
        value={stage}
        onChange={setStage}
        options={[
          ...(Object.keys(REQUEST_STAGES) as RequestStage[]).map((key) => ({
            value: key,
            label: REQUEST_STAGES[key].label,
            hint: REQUEST_STAGES[key].hint,
            icon: STAGE_ICON[key],
            count: count(key),
          })),
          { value: 'all', label: 'All', hint: 'Every request', icon: Layers, count: requests.length },
        ]}
      />

      <ListCard
        label="Request list"
        search={{ label: 'Search requests', value: query, onChange: setQuery, placeholder: 'Request number, name or words' }}
        sort={{
          value: sort,
          onChange: setSort,
          options: [
            { value: 'needed', label: 'Needed soonest' },
            { value: 'newest', label: 'Newest first' },
            { value: 'oldest', label: 'Oldest first' },
          ],
        }}
        filterCount={kind ? 1 : 0}
        filters={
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
        }
        summary={
          <>
            Showing <strong className="text-text">{plural(visible.length, 'request')}</strong>
            {stage !== 'all' && ` · ${REQUEST_STAGES[stage].label.toLowerCase()}`}
          </>
        }
        onClear={
          filtered
            ? () => {
                setQuery('');
                setKind('');
                setStage('todo');
              }
            : undefined
        }
      >
        {visible.length === 0 ? (
          <EmptyState title="No requests here">Try another stage, or clear the search and filters.</EmptyState>
        ) : (
          <Records
            caption="Custom and bulk requests"
            rows={visible}
            rowKey={(request) => request.id}
            minWidth="58rem"
            columns={[
              {
                header: 'Request',
                cell: (request) => (
                  <>
                    <Link href={routes.customOrder(request.ref)} className="font-semibold text-brand hover:underline">
                      {request.ref}
                    </Link>
                    <p className="text-xs text-text-muted">
                      {age(request.createdAt, today)} · {KIND_LABEL[request.kind]}
                      {request.kind === 'bulk' && ` · ${request.quantity} pieces`}
                    </p>
                  </>
                ),
              },
              { header: 'Customer', cell: (request) => <span className="font-semibold">{request.customer.name}</span> },
              {
                header: 'What they want',
                className: 'max-w-72',
                cell: (request) => (
                  <>
                    <span className="line-clamp-2">{request.description}</span>
                    {request.collectionName && <p className="text-xs text-text-muted">{request.collectionName}</p>}
                  </>
                ),
              },
              {
                header: 'Needed by',
                cell: (request) => {
                  const due = neededByText(request, today);
                  return (
                    <>
                      {request.neededByDate ? formatDate(request.neededByDate) : 'Flexible'}
                      {due && <p className={`text-xs font-semibold ${due.soon ? 'text-warning' : 'text-text-muted'}`}>{due.text}</p>}
                    </>
                  );
                },
              },
              { header: 'Quotation', align: 'right', cell: quoteAmount },
              {
                header: 'Status and next step',
                cell: (request) => (
                  <>
                    <StatusBadge tone={REQUEST_STATUS[request.status].tone}>{REQUEST_STATUS[request.status].label}</StatusBadge>
                    <p className="mt-1 text-xs text-text-muted">Next: {nextStep(request.status, request.orderRef)}</p>
                  </>
                ),
              },
              {
                header: 'Open',
                action: true,
                cell: (request) => (
                  <Link href={routes.customOrder(request.ref)} className={buttonClass('secondary', 'whitespace-nowrap')}>
                    Open<span className="sr-only"> request {request.ref}</span>
                  </Link>
                ),
              },
            ]}
          />
        )}
      </ListCard>
    </div>
  );
}

/** A small request list for a customer's page. */
export function RequestTable({ requests }: { requests: AdminRequest[] }) {
  if (requests.length === 0) return <EmptyState title="No custom or bulk requests" />;
  return (
    <Records
      caption="Custom and bulk requests"
      rows={requests}
      rowKey={(request) => request.id}
      minWidth="32rem"
      columns={[
        {
          header: 'Request',
          cell: (request) => (
            <>
              <Link href={routes.customOrder(request.ref)} className="font-semibold text-brand hover:underline">
                {request.ref}
              </Link>
              <p className="text-xs text-text-muted">{KIND_LABEL[request.kind]}</p>
            </>
          ),
        },
        { header: 'Submitted', cell: (request) => formatDate(request.createdAt) },
        { header: 'Quotation', align: 'right', cell: quoteAmount },
        {
          header: 'Status',
          cell: (request) => (
            <StatusBadge tone={REQUEST_STATUS[request.status].tone}>{REQUEST_STATUS[request.status].label}</StatusBadge>
          ),
        },
      ]}
    />
  );
}
