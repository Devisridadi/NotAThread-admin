'use client';

import type { OrderStatus, OrderType } from '@nat/contracts/enums';
import {
  ArrowRight,
  CircleCheck,
  Hammer,
  Inbox,
  type LucideIcon,
  Receipt,
  SlidersHorizontal,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { formatDate, formatInr, formatPhone, plural } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { SelectField, TextField } from '@/shared/ui/form-field';
import { SearchBox } from '@/shared/ui/search-box';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Table, Td, Th } from '@/shared/ui/table';
import type { AdminOrder } from '../types/admin-order';
import { NEXT_STEP, ORDER_STATUS, ORDER_TYPE, PAYMENT_STATUS, STAGES, type OrderStage } from '../types/labels';

type StageFilter = 'open' | OrderStage | 'all';
type Sort = 'newest' | 'oldest' | 'total' | 'due';

const STAGE_ICON: Record<OrderStage, LucideIcon> = {
  confirm: Receipt,
  making: Hammer,
  delivery: Truck,
  done: CircleCheck,
  cancelled: XCircle,
};

const OPEN: OrderStatus[] = [...STAGES.confirm.statuses, ...STAGES.making.statuses, ...STAGES.delivery.statuses];

/** The date part of an ISO time in India, for comparing with date inputs. */
function indiaDate(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(iso));
}

/** "Today", "Yesterday", "4 days ago", or the date. `today` comes from the server so both sides agree. */
function age(iso: string, today: string): string {
  const days = Math.round((Date.parse(today) - Date.parse(indiaDate(iso))) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDate(iso);
}

function itemsText(order: AdminOrder): string {
  const [first, ...rest] = order.items;
  if (!first) return 'No items';
  const name = `${first.quantity > 1 ? `${first.quantity} × ` : ''}${first.nameSnapshot}`;
  return rest.length ? `${name} + ${plural(rest.length, 'more item')}` : name;
}

function inStage(order: AdminOrder, stage: StageFilter): boolean {
  if (stage === 'all') return true;
  if (stage === 'open') return OPEN.includes(order.status);
  return STAGES[stage].statuses.includes(order.status);
}

interface OrderListProps {
  orders: AdminOrder[];
  /** Today's date in India, YYYY-MM-DD. */
  today: string;
}

export function OrderList({ orders, today }: OrderListProps) {
  const [stage, setStage] = useState<StageFilter>('open');
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [type, setType] = useState<OrderType | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState<Sort>('newest');

  const extraFilters = [status, type, from, to].filter(Boolean).length;
  const clearAll = () => {
    setQuery('');
    setStatus('');
    setType('');
    setFrom('');
    setTo('');
    setStage('open');
  };

  const visible = orders
    .filter((order) => {
      if (!inStage(order, stage)) return false;
      if (status && order.status !== status) return false;
      if (type && order.type !== type) return false;
      const day = indiaDate(order.placedAt);
      if (from && day < from) return false;
      if (to && day > to) return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      const haystack = [order.ref, order.customer.name, order.customer.email, order.customer.phoneE164 ?? '', order.shippingAddress.city]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q) || haystack.replace(/\s/g, '').includes(q.replace(/\s/g, ''));
    })
    .sort((a, b) => {
      if (sort === 'oldest') return a.placedAt.localeCompare(b.placedAt);
      if (sort === 'total') return b.pricing.totalPaise - a.pricing.totalPaise;
      if (sort === 'due') return b.balancePaise - a.balancePaise;
      return b.placedAt.localeCompare(a.placedAt);
    });

  const openCount = orders.filter((order) => OPEN.includes(order.status)).length;
  const dueTotal = orders.filter((order) => OPEN.includes(order.status)).reduce((sum, order) => sum + order.balancePaise, 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Stage cards: they show the count and filter the list. */}
      <div role="group" aria-label="Show orders by stage" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StageCard
          active={stage === 'open'}
          onClick={() => setStage('open')}
          icon={Inbox}
          label="All open"
          hint={`${formatInr(dueTotal)} still to collect`}
          count={openCount}
        />
        {(Object.keys(STAGES) as OrderStage[]).map((key) => (
          <StageCard
            key={key}
            active={stage === key}
            onClick={() => setStage(key)}
            icon={STAGE_ICON[key]}
            label={STAGES[key].label}
            hint={STAGES[key].hint}
            count={orders.filter((order) => STAGES[key].statuses.includes(order.status)).length}
          />
        ))}
      </div>

      <section aria-label="Order list" className="rounded-2xl border border-border bg-surface">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <SearchBox
              label="Search orders"
              value={query}
              onChange={setQuery}
              placeholder="Order number, customer, phone or city"
              className="flex-1"
            />
            <SelectField
              label="Sort by"
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              options={[
                { value: 'newest', label: 'Newest first' },
                { value: 'oldest', label: 'Oldest first' },
                { value: 'total', label: 'Highest total' },
                { value: 'due', label: 'Most still due' },
              ]}
              className="lg:w-52"
            />
            <button
              type="button"
              aria-expanded={showFilters}
              aria-controls="order-filters"
              onClick={() => setShowFilters((value) => !value)}
              className={buttonClass('secondary')}
            >
              <SlidersHorizontal aria-hidden className="size-4" />
              More filters{extraFilters > 0 && ` (${extraFilters})`}
            </button>
          </div>
          {showFilters && (
            <div id="order-filters" className="grid gap-3 rounded-xl bg-surface-muted/40 p-3 sm:grid-cols-2 xl:grid-cols-4">
              <SelectField
                label="Exact status"
                placeholder="Any status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as OrderStatus | '');
                  if (event.target.value) setStage('all');
                }}
                options={Object.entries(ORDER_STATUS).map(([value, item]) => ({ value, label: item.label }))}
              />
              <SelectField
                label="Order type"
                placeholder="Shop and custom"
                value={type}
                onChange={(event) => setType(event.target.value as OrderType | '')}
                options={Object.entries(ORDER_TYPE).map(([value, label]) => ({ value, label }))}
              />
              <TextField label="Placed from" type="date" value={from} max={to || today} onChange={(event) => setFrom(event.target.value)} />
              <TextField label="Placed to" type="date" value={to} min={from || undefined} max={today} onChange={(event) => setTo(event.target.value)} />
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-text-muted" aria-live="polite">
              Showing <strong className="text-text">{plural(visible.length, 'order')}</strong>
              {stage === 'open' ? ' still open' : stage === 'all' ? '' : ` · ${STAGES[stage].label.toLowerCase()}`}
            </p>
            {(query || extraFilters > 0 || stage !== 'open') && (
              <button type="button" onClick={clearAll} className={buttonClass('quiet')}>
                <X aria-hidden className="size-4" />
                Clear filters
              </button>
            )}
          </div>
        </div>

        {visible.length === 0 ? (
          <EmptyState title="No orders match">Try another stage, or clear the search and filters.</EmptyState>
        ) : (
          <>
            {/* Phones: one card per order. */}
            <ul className="divide-y divide-border md:hidden">
              {visible.map((order) => (
                <li key={order.id}>
                  <Link href={routes.order(order.ref)} className="block p-4 hover:bg-surface-muted/30">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-brand">{order.ref}</p>
                        <p className="text-xs text-text-muted">
                          {age(order.placedAt, today)} · {ORDER_TYPE[order.type]}
                        </p>
                      </div>
                      <p className="text-right font-semibold tabular-nums">{formatInr(order.pricing.totalPaise)}</p>
                    </div>
                    <p className="mt-2 text-sm">
                      {order.customer.name} · {order.shippingAddress.city}
                    </p>
                    <p className="text-sm text-text-muted">{itemsText(order)}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge tone={ORDER_STATUS[order.status].tone}>{ORDER_STATUS[order.status].label}</StatusBadge>
                      <StatusBadge tone={PAYMENT_STATUS[order.paymentStatus].tone}>{PAYMENT_STATUS[order.paymentStatus].label}</StatusBadge>
                      {order.balancePaise > 0 && order.status !== 'cancelled' && (
                        <span className="text-xs font-semibold text-warning">{formatInr(order.balancePaise)} due</span>
                      )}
                    </div>
                    {NEXT_STEP[order.status] && (
                      <p className="mt-2 flex items-center gap-1 text-sm font-semibold text-brand">
                        Next: {NEXT_STEP[order.status]} <ArrowRight aria-hidden className="size-4" />
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>

            {/* Tablets and up: a table. */}
            <div className="hidden md:block">
              <Table caption="Orders" minWidth="60rem">
                <thead>
                  <tr>
                    <Th>Order</Th>
                    <Th>Customer</Th>
                    <Th>Items</Th>
                    <Th className="text-right">Total</Th>
                    <Th>Status and next step</Th>
                    <Th>Payment</Th>
                    <Th>
                      <span className="sr-only">Open</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((order) => (
                    <tr key={order.id} className="hover:bg-surface-muted/30">
                      <Td>
                        <Link href={routes.order(order.ref)} className="font-semibold text-brand hover:underline">
                          {order.ref}
                        </Link>
                        <p className="text-xs text-text-muted">
                          <time dateTime={order.placedAt} title={formatDate(order.placedAt)}>
                            {age(order.placedAt, today)}
                          </time>{' '}
                          · {ORDER_TYPE[order.type]}
                        </p>
                      </Td>
                      <Td>
                        <span className="font-semibold">{order.customer.name}</span>
                        <p className="text-xs text-text-muted">
                          {order.shippingAddress.city} · {formatPhone(order.customer.phoneE164)}
                        </p>
                      </Td>
                      <Td className="max-w-64">
                        <span className="line-clamp-2">{itemsText(order)}</span>
                      </Td>
                      <Td className="text-right tabular-nums">
                        <span className="font-semibold">{formatInr(order.pricing.totalPaise)}</span>
                        {order.balancePaise > 0 && order.status !== 'cancelled' && (
                          <p className="text-xs font-semibold text-warning">{formatInr(order.balancePaise)} due</p>
                        )}
                      </Td>
                      <Td>
                        <StatusBadge tone={ORDER_STATUS[order.status].tone}>{ORDER_STATUS[order.status].label}</StatusBadge>
                        {NEXT_STEP[order.status] && <p className="mt-1 text-xs text-text-muted">Next: {NEXT_STEP[order.status]}</p>}
                      </Td>
                      <Td>
                        <StatusBadge tone={PAYMENT_STATUS[order.paymentStatus].tone}>
                          {PAYMENT_STATUS[order.paymentStatus].label}
                        </StatusBadge>
                      </Td>
                      <Td className="text-right">
                        <Link href={routes.order(order.ref)} className={buttonClass('secondary', 'whitespace-nowrap')}>
                          Open<span className="sr-only"> order {order.ref}</span>
                        </Link>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

interface StageCardProps {
  active: boolean;
  onClick: () => void;
  icon: LucideIcon;
  label: string;
  hint: string;
  count: number;
}

function StageCard({ active, onClick, icon: Icon, label, hint, count }: StageCardProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
        active ? 'border-brand bg-brand text-brand-contrast' : 'border-border bg-surface hover:border-brand/60'
      }`}
    >
      <Icon aria-hidden className={`size-5 ${active ? 'text-gold' : 'text-text-muted'}`} />
      <span className="mt-2 text-3xl font-semibold tabular-nums">{count}</span>
      <span className="font-semibold">{label}</span>
      <span className={`text-xs ${active ? 'text-brand-contrast/80' : 'text-text-muted'}`}>{hint}</span>
    </button>
  );
}
