'use client';

import type { OrderType } from '@nat/contracts/enums';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatInr } from '@/shared/lib/format';
import { buttonClass } from '@/shared/ui/button-styles';
import { SelectField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StatGrid, StatTile } from '@/shared/ui/stat-tile';
import { Table, Td, Th } from '@/shared/ui/table';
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
  const average = summary.orders - summary.cancelled > 0 ? Math.round(summary.salesPaise / (summary.orders - summary.cancelled)) : 0;

  const download = () => {
    const blob = new Blob([`﻿${toCsv(rows)}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `not-a-thread-sales-${from || 'start'}-to-${to || today}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 md:flex-row md:flex-wrap md:items-end">
        <SelectField
          label="Period"
          value={preset}
          onChange={(event) => setPreset(event.target.value as Preset)}
          options={[
            { value: 'this_month', label: 'This month' },
            { value: 'last_month', label: 'Last month' },
            { value: 'last_3', label: 'Last 3 months' },
            { value: 'all', label: 'Everything' },
            { value: 'custom', label: 'Choose dates' },
          ]}
          className="md:w-48"
        />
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
          className="md:w-48"
        />
        <button type="button" onClick={download} disabled={rows.length === 0} className={buttonClass('secondary', 'md:ml-auto')}>
          <Download aria-hidden className="size-4" />
          Download CSV
        </button>
      </div>

      <p className="text-sm text-text-muted" aria-live="polite">
        {rows.length} orders {from ? `from ${from}` : 'from the start'} {to ? `to ${to}` : 'to today'}.
      </p>

      <StatGrid>
        <StatTile label="Orders" value={summary.orders} />
        <StatTile label="Sales" value={formatInr(summary.salesPaise)} />
        <StatTile label="Average order" value={formatInr(average)} />
        <StatTile label="Collected" value={formatInr(summary.collectedPaise)} />
        <StatTile label="Still to collect" value={formatInr(summary.outstandingPaise)} />
        <StatTile label="Cancelled" value={summary.cancelled} />
      </StatGrid>

      <Panel title="Sales by month">
        <MonthlyChart months={summary.months} title="Sales by month for the chosen period" />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Products" flush>
          <Table caption="Sales by product" minWidth="28rem">
            <thead>
              <tr>
                <Th>Product</Th>
                <Th className="text-right">Sold</Th>
                <Th className="text-right">Sales</Th>
              </tr>
            </thead>
            <tbody>
              {summary.bestSellers.map((row) => (
                <tr key={row.product}>
                  <Td>{row.product}</Td>
                  <Td className="text-right tabular-nums">{row.quantity}</Td>
                  <Td className="text-right tabular-nums">{formatInr(row.revenuePaise)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Panel>
        <Panel title="Payments by method" flush>
          <Table caption="Money collected by payment method" minWidth="24rem">
            <thead>
              <tr>
                <Th>Method</Th>
                <Th className="text-right">Collected</Th>
              </tr>
            </thead>
            <tbody>
              {summary.byMethod.map((row) => (
                <tr key={row.method}>
                  <Td>{METHOD_LABEL[row.method]}</Td>
                  <Td className="text-right tabular-nums">{formatInr(row.paise)}</Td>
                </tr>
              ))}
              <tr>
                <Td className="font-semibold">Refunded</Td>
                <Td className="text-right tabular-nums">− {formatInr(summary.refundedPaise)}</Td>
              </tr>
            </tbody>
          </Table>
        </Panel>
      </div>
    </div>
  );
}
