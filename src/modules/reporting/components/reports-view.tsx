'use client';

import type { OrderType } from '@nat/contracts/enums';
import { Download, IndianRupee, Receipt, ShoppingBag, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatDate, formatInr, plural } from '@/shared/lib/format';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { FilterTabs } from '@/shared/ui/filter-tabs';
import { SelectField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { Records } from '@/shared/ui/records';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';
import type { SaleFact } from '../services/reporting.service';
import { METHOD_LABEL, summarise } from '../types/summary';
import { MonthlyChart } from './monthly-chart';

type Preset = 'this_month' | 'last_month' | 'last_3' | 'all' | 'custom';

const dayOf = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(iso));

function rangeFor(preset: Preset, today: string): [string, string] {
  const [y = 2026, m = 1] = today.split('-').map(Number);
  const first = (year: number, month: number) => {
    const date = new Date(Date.UTC(year, month - 1, 1));
    return date.toISOString().slice(0, 10);
  };
  const last = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  if (preset === 'this_month') return [first(y, m), today];
  if (preset === 'last_month') return [first(y, m - 1), last(y, m - 1)];
  if (preset === 'last_3') return [first(y, m - 2), today];
  return ['', ''];
}

function toCsv(rows: SaleFact[]): string {
  const head = ['Order', 'Placed', 'Type', 'Status', 'Total (INR)', 'Paid (INR)', 'Refunded (INR)', 'Method', 'Items'];
  const cell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const body = rows.map((row) =>
    [
      row.ref,
      dayOf(row.placedAt),
      row.type,
      row.status,
      (row.totalPaise / 100).toFixed(2),
      (row.paidPaise / 100).toFixed(2),
      (row.refundedPaise / 100).toFixed(2),
      row.method ?? '',
      row.lines.map((line) => `${line.quantity} × ${line.product}`).join('; '),
    ]
      .map(cell)
      .join(','),
  );
  return [head.map(cell).join(','), ...body].join('\r\n');
}

export function ReportsView({ facts, today }: { facts: SaleFact[]; today: string }) {
  const [preset, setPreset] = useState<Preset>('last_3');
  const [custom, setCustom] = useState<[string, string]>(['', '']);
  const [type, setType] = useState<OrderType | ''>('');

  const [from, to] = preset === 'custom' ? custom : rangeFor(preset, today);
  const rows = useMemo(
    () =>
      facts.filter((fact) => {
        const day = dayOf(fact.placedAt);
        if (from && day < from) return false;
        if (to && day > to) return false;
        return !type || fact.type === type;
      }),
    [facts, from, to, type],
  );
  const summary = summarise(rows);
  const kept = summary.orders - summary.cancelled;
  // Whole rupees: paise on an average only add noise.
  const average = kept > 0 ? Math.round(summary.salesPaise / kept / 100) * 100 : 0;

  const download = () => {
    const blob = new Blob([`﻿${toCsv(rows)}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `not-a-thread-sales-${from || 'start'}-to-${to || today}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const owed = summary.collectedPaise + summary.outstandingPaise;
  const collectedShare = owed > 0 ? Math.round((summary.collectedPaise / owed) * 100) : 0;
  const topRevenue = summary.bestSellers[0]?.revenuePaise || 1;
  const topMethod = Math.max(...summary.byMethod.map((row) => row.paise), 1);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <FilterTabs<Preset>
          label="Period"
          value={preset}
          onChange={setPreset}
          options={[
            { value: 'this_month', label: 'This month' },
            { value: 'last_month', label: 'Last month' },
            { value: 'last_3', label: 'Last 3 months' },
            { value: 'all', label: 'Everything' },
            { value: 'custom', label: 'Choose dates' },
          ]}
        />
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
          {preset === 'custom' && (
            <>
              <TextField label="From" type="date" value={custom[0]} max={custom[1] || today} onChange={(e) => setCustom([e.target.value, custom[1]])} />
              <TextField label="To" type="date" value={custom[1]} min={custom[0]} max={today} onChange={(e) => setCustom([custom[0], e.target.value])} />
            </>
          )}
          <SelectField
            label="Order type"
            placeholder="Shop and custom"
            value={type}
            onChange={(event) => setType(event.target.value as OrderType | '')}
            options={[
              { value: 'regular', label: 'Shop orders' },
              { value: 'custom', label: 'Custom orders' },
            ]}
            className="md:w-56"
          />
          <button type="button" onClick={download} disabled={rows.length === 0} className={buttonClass('primary', 'md:ml-auto')}>
            <Download aria-hidden className="size-4" />
            Download CSV
          </button>
        </div>
        <p className="text-sm text-text-muted" aria-live="polite">
          <strong className="text-text">{plural(rows.length, 'order')}</strong>{' '}
          {from ? `from ${formatDate(from)}` : 'from the start'} {to ? `to ${formatDate(to)}` : 'to today'}.
        </p>
      </div>

      <SummaryCards>
        <SummaryCard
          icon={IndianRupee}
          label="Sales"
          value={formatInr(summary.salesPaise)}
          note={`Average order ${formatInr(average)}`}
        />
        <SummaryCard icon={Wallet} label="Collected" value={formatInr(summary.collectedPaise)} note={`${collectedShare}% of what is owed`} />
        <SummaryCard
          icon={Receipt}
          label="Still to collect"
          value={formatInr(summary.outstandingPaise)}
          note={`${formatInr(summary.refundedPaise)} refunded`}
        />
        <SummaryCard icon={ShoppingBag} label="Orders" value={summary.orders} note={`${summary.cancelled} cancelled`} />
      </SummaryCards>

      <Panel title="Sales by month">
        <MonthlyChart months={summary.months} title="Sales by month for the chosen period" />
      </Panel>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Products" description="Best sellers first." flush>
          {summary.bestSellers.length === 0 ? (
            <EmptyState title="No sales in this period" />
          ) : (
            <Records
              caption="Sales by product"
              rows={summary.bestSellers}
              rowKey={(row) => row.product}
              minWidth="28rem"
              columns={[
                {
                  header: 'Product',
                  cell: (row) => (
                    <>
                      <span className="font-semibold">{row.product}</span>
                      <Share part={row.revenuePaise} whole={topRevenue} />
                    </>
                  ),
                  className: 'w-1/2',
                },
                { header: 'Sold', align: 'right', cell: (row) => row.quantity },
                { header: 'Sales', align: 'right', cell: (row) => formatInr(row.revenuePaise) },
              ]}
            />
          )}
        </Panel>
        <Panel title="Payments by method" description="Money actually received.">
          {summary.byMethod.length === 0 ? (
            <p className="text-sm text-text-muted">No payments in this period.</p>
          ) : (
            <ul className="flex flex-col gap-3 text-sm">
              {summary.byMethod.map((row) => (
                <li key={row.method}>
                  <div className="flex justify-between gap-4">
                    <span className="font-semibold">{METHOD_LABEL[row.method]}</span>
                    <span className="tabular-nums">{formatInr(row.paise)}</span>
                  </div>
                  <Share part={row.paise} whole={topMethod} />
                </li>
              ))}
              <li className="flex justify-between gap-4 border-t border-border pt-3">
                <span className="font-semibold">Refunded</span>
                <span className="tabular-nums">− {formatInr(summary.refundedPaise)}</span>
              </li>
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/** A thin bar showing an amount against the largest one. The number beside it carries the value. */
function Share({ part, whole }: { part: number; whole: number }) {
  return (
    <span aria-hidden className="mt-1.5 block h-1.5 rounded-full bg-chart-grid">
      <span className="block h-full rounded-full bg-chart" style={{ width: `${Math.round((part / whole) * 100)}%` }} />
    </span>
  );
}
