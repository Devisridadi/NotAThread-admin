'use client';

import type { OrderType } from '@nat/contracts/enums';
import { shopPaths } from '@nat/contracts/paths';
import type { ReportSummary, SalesOrderRow } from '@nat/contracts/reporting';
import { BadgePercent, Download, IndianRupee, Receipt, ShoppingBag, Undo2, Wallet } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { adminRequest, problemsOf } from '@/shared/lib/admin-client';
import { formatDate, formatInr, plural } from '@/shared/lib/format';
import { buttonClass } from '@/shared/ui/button-styles';
import { ProductPicture } from '@/shared/ui/product-picture';
import { EmptyState } from '@/shared/ui/empty-state';
import { FilterTabs } from '@/shared/ui/filter-tabs';
import { SelectField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { Records } from '@/shared/ui/records';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';
import { METHOD_LABEL, stagesOf } from '../types/summary';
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

function toCsv(rows: SalesOrderRow[]): string {
  const head = ['Order', 'Placed', 'Type', 'Status', 'Discount (INR)', 'Total (INR)', 'Paid (INR)', 'Refunded (INR)', 'Still to collect (INR)', 'Items'];
  // A leading = + - @ would be read as a formula by a spreadsheet.
  const cell = (value: string | number) => `"${String(value).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  const rupees = (paise: number) => (paise / 100).toFixed(2);
  const body = rows.map((row) =>
    [row.ref, dayOf(row.placedAt), row.type, row.status, rupees(row.discountPaise), rupees(row.totalPaise), rupees(row.paidPaise), rupees(row.refundedPaise), rupees(row.outstandingPaise), row.items]
      .map(cell)
      .join(','),
  );
  return [head.map(cell).join(','), ...body].join('\r\n');
}

const rangeOf = (preset: Preset, custom: [string, string], today: string) => (preset === 'custom' ? custom : rangeFor(preset, today));

export function ReportsView({ initial, today }: { initial: ReportSummary; today: string }) {
  const [preset, setPreset] = useState<Preset>('last_3');
  const [custom, setCustom] = useState<[string, string]>(['', '']);
  const [type, setType] = useState<OrderType | ''>('');
  const [summary, setSummary] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const first = useRef(true);

  const [from, to] = rangeOf(preset, custom, today);
  const query = new URLSearchParams(Object.entries({ from, to, type }).filter(([, value]) => value)).toString();

  // The server works the figures out again for each choice.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    let current = true;
    setLoading(true);
    adminRequest<ReportSummary>(`${shopPaths.admin.reports.summary}?${query}`).then(
      (next) => {
        if (!current) return;
        setSummary(next);
        setProblem(null);
        setLoading(false);
      },
      (error: unknown) => {
        if (!current) return;
        setProblem(problemsOf(error).join(' '));
        setLoading(false);
      },
    );
    return () => {
      current = false;
    };
  }, [query]);

  const { kept, cancelled } = stagesOf(summary);
  // Whole rupees: paise on an average only add noise.
  const average = kept > 0 ? Math.round(summary.salesPaise / kept / 100) * 100 : 0;

  const download = async () => {
    try {
      const rows = await adminRequest<SalesOrderRow[]>(`${shopPaths.admin.reports.orders}?${query}`);
      const blob = new Blob([`\ufeff${toCsv(rows)}`], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `not-a-thread-sales-${from || 'start'}-to-${to || today}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setProblem(problemsOf(error).join(' '));
    }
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
          <button type="button" onClick={() => void download()} disabled={summary.orders === 0} className={buttonClass('primary', 'md:ml-auto')}>
            <Download aria-hidden className="size-4" />
            Download CSV
          </button>
        </div>
        <p className="text-sm text-text-muted" aria-live="polite">
          <strong className="text-text">{loading ? 'Working it out…' : plural(summary.orders, 'order')}</strong>{' '}
          {from ? `from ${formatDate(from)}` : 'from the start'} {to ? `to ${formatDate(to)}` : 'to today'}.
        </p>
        {problem && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {problem}
          </p>
        )}
        <p className="text-xs text-text-muted">Order value, discounts and what is still to collect count by the day an order was placed; money received and refunded by the day it moved.</p>
      </div>

      <SummaryCards>
        <SummaryCard icon={IndianRupee} label="Gross order value" value={formatInr(summary.grossPaise)} note={`Before discounts · ${formatInr(summary.salesPaise)} after`} />
        <SummaryCard icon={BadgePercent} label="Discounts" value={formatInr(summary.discountPaise)} note="Offers and quotation discounts" />
        <SummaryCard icon={ShoppingBag} label="Orders" value={summary.orders} note={`${cancelled} cancelled · average ${formatInr(average)}`} />
      </SummaryCards>
      {/* Money on its own row, so each amount stays on one line. */}
      <SummaryCards>
        <SummaryCard icon={Wallet} label="Collected" value={formatInr(summary.collectedPaise)} note="Money received" />
        <SummaryCard icon={Receipt} label="Still to collect" value={formatInr(summary.outstandingPaise)} note="On orders not cancelled" />
        <SummaryCard icon={Undo2} label="Refunded" value={formatInr(summary.refundedPaise)} note="Money paid back" />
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
                    <div className="flex items-center gap-3">
                      <ProductPicture name={row.product} />
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold">{row.product}</span>
                        <Share part={row.revenuePaise} whole={topRevenue} />
                      </div>
                    </div>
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
