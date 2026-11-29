'use client';

import { useState } from 'react';
import { formatDateTime, nowIso } from '@/shared/lib/format';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { FilterTabs } from '@/shared/ui/filter-tabs';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField, SelectField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { SearchBox } from '@/shared/ui/search-box';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Table, Td, Th } from '@/shared/ui/table';
import type { MadeToOrderRow, StockMove, StockRow } from '../services/inventory.service';

const MOVE_LABEL: Record<StockMove['kind'], string> = {
  received: 'Received',
  correction: 'Count correction',
  damaged: 'Damaged or lost',
  order: 'Order',
  cancelled_order: 'Order cancelled',
};

type Level = 'all' | 'low' | 'out';

function level(row: StockRow): 'ok' | 'low' | 'out' {
  const available = row.onHand - row.reserved;
  if (available <= 0) return 'out';
  return available <= row.lowAt ? 'low' : 'ok';
}

interface StockManagerProps {
  rows: StockRow[];
  moves: StockMove[];
  madeToOrder: MadeToOrderRow[];
}

export function StockManager({ rows: initialRows, moves: initialMoves, madeToOrder: initialMto }: StockManagerProps) {
  const [rows, setRows] = useState(initialRows);
  const [moves, setMoves] = useState(initialMoves);
  const [mto, setMto] = useState(initialMto);
  const [filter, setFilter] = useState<Level>('all');
  const [query, setQuery] = useState('');
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, showFlash] = useFlash();

  const visible = rows.filter((row) => {
    if (filter !== 'all' && level(row) !== filter) return false;
    const q = query.trim().toLowerCase();
    return !q || `${row.productName} ${row.variantLabel} ${row.sku}`.toLowerCase().includes(q);
  });
  const current = rows.find((row) => row.sku === adjusting) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <Flash message={flash} />
      <Panel title="Ready-made stock" description="Available = on hand minus what open orders hold." flush>
        <div className="flex flex-col gap-4 border-b border-border p-5 md:flex-row md:items-end md:justify-between">
          <SearchBox label="Search stock" value={query} onChange={setQuery} placeholder="Product or SKU" className="md:w-80" />
          <FilterTabs
            label="Stock level"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All', count: rows.length },
              { value: 'low', label: 'Low', count: rows.filter((row) => level(row) === 'low').length },
              { value: 'out', label: 'Out', count: rows.filter((row) => level(row) === 'out').length },
            ]}
          />
        </div>
        {visible.length === 0 ? (
          <EmptyState title="Nothing at this level" />
        ) : (
          <Table caption="Stock levels" minWidth="48rem">
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>SKU</Th>
                <Th className="text-right">On hand</Th>
                <Th className="text-right">Held</Th>
                <Th className="text-right">Available</Th>
                <Th>Level</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => {
                const state = level(row);
                return (
                  <tr key={row.sku}>
                    <Td>
                      <span className="font-semibold">{row.productName}</span>
                      <p className="text-xs text-text-muted">{row.variantLabel}</p>
                    </Td>
                    <Td className="font-mono text-xs">{row.sku}</Td>
                    <Td className="text-right tabular-nums">{row.onHand}</Td>
                    <Td className="text-right tabular-nums">{row.reserved}</Td>
                    <Td className="text-right font-semibold tabular-nums">{Math.max(row.onHand - row.reserved, 0)}</Td>
                    <Td>
                      <StatusBadge tone={state === 'ok' ? 'success' : state === 'low' ? 'warning' : 'danger'}>
                        {state === 'ok' ? 'In stock' : state === 'low' ? `Low (≤ ${row.lowAt})` : 'Out of stock'}
                      </StatusBadge>
                    </Td>
                    <Td className="text-right">
                      <button
                        type="button"
                        className={buttonClass('secondary')}
                        aria-expanded={adjusting === row.sku}
                        aria-controls="stock-adjust"
                        onClick={() => {
                          setAdjusting(adjusting === row.sku ? null : row.sku);
                          setError(null);
                        }}
                      >
                        Adjust<span className="sr-only"> {row.productName} {row.variantLabel}</span>
                      </button>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        {current && (
          <form
            id="stock-adjust"
            {...previewSubmit((data) => {
              const change = Number(text(data, 'change'));
              const reason = text(data, 'reason');
              const kind = text(data, 'kind') as StockMove['kind'];
              if (!Number.isInteger(change) || change === 0) return setError('Enter a whole number, such as 5 or -2.');
              if (current.onHand + change < current.reserved)
                return setError(`That leaves less than the ${current.reserved} held by open orders.`);
              if (reason.length < 5) return setError('Write a reason of at least 5 characters.');
              setError(null);
              setRows((list) => list.map((row) => (row.sku === current.sku ? { ...row, onHand: row.onHand + change } : row)));
              setMoves((list) => [{ id: `sm-${Date.now()}`, at: nowIso(), sku: current.sku, change, kind, reason }, ...list]);
              setAdjusting(null);
              showFlash(`${current.productName} (${current.variantLabel}) is now ${current.onHand + change} on hand`);
            })}
            noValidate
            className="grid gap-3 border-t border-border bg-surface-muted/40 p-5 md:grid-cols-4"
          >
            <p className="font-semibold md:col-span-4">
              Adjust {current.productName}, {current.variantLabel} (now {current.onHand} on hand)
            </p>
            <SelectField
              label="Why"
              name="kind"
              options={[
                { value: 'received', label: MOVE_LABEL.received },
                { value: 'correction', label: MOVE_LABEL.correction },
                { value: 'damaged', label: MOVE_LABEL.damaged },
              ]}
            />
            <TextField label="Change" name="change" required inputMode="numeric" hint="Use a minus sign to remove" error={error} />
            <TextField label="Reason" name="reason" required className="md:col-span-2" hint="Kept in the audit log" />
            <div className="flex flex-wrap gap-2 md:col-span-4">
              <button type="submit" className={buttonClass('primary')}>
                Save adjustment
              </button>
              <button type="button" className={buttonClass('secondary')} onClick={() => setAdjusting(null)}>
                Close
              </button>
            </div>
          </form>
        )}
      </Panel>

      <Panel title="Made-to-order availability" description="Pause a product when the workshop is full. Customers see it as unavailable.">
        <ul className="divide-y divide-border">
          {mto.map((row) => (
            <li key={row.productId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{row.productName}</p>
                <p className="text-sm text-text-muted">
                  {row.leadTimeDays} days to make · {row.openOrders} open orders
                </p>
              </div>
              <CheckboxField
                label="Taking new orders"
                checked={row.accepting}
                onChange={(event) => {
                  const accepting = event.target.checked;
                  setMto((list) => list.map((item) => (item.productId === row.productId ? { ...item, accepting } : item)));
                  showFlash(`${row.productName} ${accepting ? 'is taking orders again' : 'is paused'}`);
                }}
              />
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Stock history" flush>
        <Table caption="Stock changes" minWidth="40rem">
          <thead>
            <tr>
              <Th>When</Th>
              <Th>SKU</Th>
              <Th>Type</Th>
              <Th className="text-right">Change</Th>
              <Th>Reason</Th>
            </tr>
          </thead>
          <tbody>
            {moves.map((move) => (
              <tr key={move.id}>
                <Td className="whitespace-nowrap">{formatDateTime(move.at)}</Td>
                <Td className="font-mono text-xs">{move.sku}</Td>
                <Td>{MOVE_LABEL[move.kind]}</Td>
                <Td className={`text-right font-semibold tabular-nums ${move.change > 0 ? 'text-success' : 'text-danger'}`}>
                  {move.change > 0 ? `+${move.change}` : move.change}
                </Td>
                <Td>{move.reason}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Panel>
    </div>
  );
}
