'use client';

import { CircleCheck, Layers, PackageX, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { shopPaths } from '@nat/contracts/paths';
import { adminRequest, problemsOf } from '@/shared/lib/admin-client';
import { formatDateTime, plural } from '@/shared/lib/format';
import { text } from '@/shared/lib/form-text';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField, SelectField, TextField } from '@/shared/ui/form-field';
import { ListCard } from '@/shared/ui/list-card';
import { Panel } from '@/shared/ui/panel';
import { ProductPicture } from '@/shared/ui/product-picture';
import { Records } from '@/shared/ui/records';
import { StageCards } from '@/shared/ui/stage-cards';
import { StatusBadge } from '@/shared/ui/status-badge';
import type { MadeToOrderRow, StockMove, StockRow } from '@nat/contracts/inventory';

const MOVE_LABEL: Record<StockMove['kind'], string> = {
  received: 'Received',
  correction: 'Count correction',
  damaged: 'Damaged or lost',
  order: 'Order',
  cancelled_order: 'Order cancelled',
};

type Level = 'ok' | 'low' | 'out';
type Filter = 'all' | Level;
type Sort = 'urgent' | 'name' | 'most';

/** Orders take their pieces off when they are placed, so what is on hand is what can be sold. */
const available = (row: StockRow) => row.onHand;

function level(row: StockRow): Level {
  if (available(row) === 0) return 'out';
  return available(row) <= row.lowAt ? 'low' : 'ok';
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
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('urgent');
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, showFlash] = useFlash();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [problems, setProblems] = useState<string[]>([]);

  /** Saves on the server first; the list shows the level the server reports. */
  const adjust = async (row: StockRow, body: { kind: string; change: number; reason: string }) => {
    setProblems([]);
    try {
      const saved = await adminRequest<StockRow>(shopPaths.admin.inventoryAdjust(row.variantId), { method: 'POST', body });
      setRows((list) => list.map((item) => (item.variantId === saved.variantId ? saved : item)));
      setAdjusting(null);
      showFlash(`${row.productName} (${row.variantLabel}) is now ${saved.onHand} on hand`);
      router.refresh();
    } catch (failure) {
      setError(problemsOf(failure)[0] ?? null);
    }
  };

  const setAccepting = async (row: MadeToOrderRow, accepting: boolean) => {
    setProblems([]);
    try {
      await adminRequest(shopPaths.admin.productAccepting(row.productId), { method: 'POST', body: { accepting } });
      setMto((list) => list.map((item) => (item.productId === row.productId ? { ...item, accepting } : item)));
      showFlash(`${row.productName} ${accepting ? 'is taking orders again' : 'is paused'}`);
    } catch (failure) {
      setProblems(problemsOf(failure));
    }
  };

  // Bring the adjustment form into view: the chosen row may be far down the list.
  useEffect(() => {
    if (!adjusting) return;
    formRef.current?.scrollIntoView({ block: 'center' });
    formRef.current?.querySelector('select')?.focus({ preventScroll: true });
  }, [adjusting]);

  const count = (key: Level) => rows.filter((row) => level(row) === key).length;
  const visible = rows
    .filter((row) => {
      if (filter !== 'all' && level(row) !== filter) return false;
      const q = query.trim().toLowerCase();
      return !q || `${row.productName} ${row.variantLabel} ${row.sku}`.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sort === 'name') return a.productName.localeCompare(b.productName);
      if (sort === 'most') return available(b) - available(a);
      return available(a) - a.lowAt - (available(b) - b.lowAt);
    });
  const current = rows.find((row) => row.sku === adjusting) ?? null;
  const productOf = (sku: string) => rows.find((row) => row.sku === sku);

  return (
    <div className="flex flex-col gap-6">
      <StageCards<Filter>
        label="Show stock by level"
        value={filter}
        onChange={setFilter}
        options={[
          {
            value: 'all',
            label: 'All choices',
            hint: `${rows.reduce((sum, row) => sum + row.onHand, 0)} pieces on hand`,
            icon: Layers,
            count: rows.length,
          },
          { value: 'ok', label: 'In stock', hint: 'Enough for now', icon: CircleCheck, count: count('ok') },
          { value: 'low', label: 'Running low', hint: 'Make more soon', icon: TriangleAlert, count: count('low') },
          { value: 'out', label: 'Out of stock', hint: 'Customers cannot buy', icon: PackageX, count: count('out'), alert: count('out') > 0 },
        ]}
      />
      <Flash message={flash} />
      {problems.length > 0 && (
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 p-4 text-sm text-danger">
          {problems.map((item) => (
            <p key={item}>{item}</p>
          ))}
        </div>
      )}

      <ListCard
        label="Ready-made stock"
        search={{ label: 'Search stock', value: query, onChange: setQuery, placeholder: 'Product, colour or SKU' }}
        sort={{
          value: sort,
          onChange: setSort,
          options: [
            { value: 'urgent', label: 'Most urgent first' },
            { value: 'name', label: 'Name A to Z' },
            { value: 'most', label: 'Most available' },
          ],
        }}
        summary={
          <>
            Showing <strong className="text-text">{plural(visible.length, 'choice')}</strong>. On hand is what is left to sell: orders take
            their pieces off when they are placed.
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
        {current && (
          <form
            ref={formRef}
            id="stock-adjust"
            method="post"
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const change = Number(text(data, 'change'));
              const reason = text(data, 'reason');
              const kind = text(data, 'kind') as 'received' | 'correction' | 'damaged';
              if (!Number.isInteger(change) || change === 0) return setError('Enter a whole number, such as 5 or -2.');
              if (current.onHand + change < 0) return setError(`There are only ${current.onHand} on hand.`);
              if (reason.length < 5) return setError('Write a reason of at least 5 characters.');
              setError(null);
              void adjust(current, { kind, change, reason });
            }}
            noValidate
            className="grid gap-3 border-b border-border bg-surface-muted/40 p-4 sm:p-5 md:grid-cols-4"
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
        {visible.length === 0 ? (
          <EmptyState title="Nothing at this level">Try another card, or clear the search.</EmptyState>
        ) : (
          <Records
            caption="Stock levels"
            rows={visible}
            rowKey={(row) => row.variantId}
            minWidth="52rem"
            columns={[
              {
                header: 'Product',
                cell: (row) => (
                  <div className="flex items-center gap-3">
                    <ProductPicture id={row.variantId} name={row.productName} />
                    <div className="min-w-0">
                      <span className="font-semibold">{row.productName}</span>
                      <p className="text-xs text-text-muted">
                        {row.variantLabel} · <span className="font-mono">{row.sku}</span>
                      </p>
                    </div>
                  </div>
                ),
              },
              { header: 'On hand', align: 'right', cell: (row) => row.onHand },
              { header: 'In open orders', align: 'right', cell: (row) => row.inOpenOrders },
              {
                header: 'Available',
                align: 'right',
                cell: (row) => <span className="text-lg font-semibold tabular-nums">{available(row)}</span>,
              },
              {
                header: 'Level',
                cell: (row) => {
                  const state = level(row);
                  return (
                    <StatusBadge tone={state === 'ok' ? 'success' : state === 'low' ? 'warning' : 'danger'}>
                      {state === 'ok' ? 'In stock' : state === 'low' ? `Low (${row.lowAt} or fewer)` : 'Out of stock'}
                    </StatusBadge>
                  );
                },
              },
              {
                header: 'Adjust',
                action: true,
                cell: (row) => (
                  <button
                    type="button"
                    className={buttonClass('secondary')}
                    aria-expanded={adjusting === row.sku}
                    onClick={() => {
                      setAdjusting(adjusting === row.sku ? null : row.sku);
                      setError(null);
                    }}
                  >
                    Adjust
                    <span className="sr-only">
                      {' '}
                      {row.productName} {row.variantLabel}
                    </span>
                  </button>
                ),
              },
            ]}
          />
        )}
      </ListCard>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Made-to-order availability" description="Pause a product when the workshop is full. Customers see it as unavailable.">
          <ul className="divide-y divide-border">
            {mto.map((row) => (
              <li key={row.productId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3">
                  <ProductPicture id={row.productId} name={row.productName} />
                  <div>
                    <p className="font-semibold">{row.productName}</p>
                    <p className="text-sm text-text-muted">
                      {row.leadTimeDays} days to make · {plural(row.openOrders, 'open order')}
                    </p>
                  </div>
                </div>
                <CheckboxField
                  label="Taking new orders"
                  checked={row.accepting}
                  onChange={(event) => void setAccepting(row, event.target.checked)}
                />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Stock history" description="Every change with its reason." flush>
          <Records
            caption="Stock changes"
            rows={moves}
            rowKey={(move) => move.id}
            minWidth="34rem"
            columns={[
              {
                header: 'Product',
                cell: (move) => {
                  const row = productOf(move.sku);
                  return (
                    <div className="flex items-center gap-3">
                      <ProductPicture id={row?.variantId} name={row?.productName ?? move.sku} size="sm" />
                      <div className="min-w-0">
                        <span className="font-semibold">{row?.productName ?? move.sku}</span>
                        <p className="text-xs text-text-muted">{row?.variantLabel}</p>
                      </div>
                    </div>
                  );
                },
              },
              {
                header: 'Change',
                align: 'right',
                cell: (move) => (
                  <span className={`font-semibold ${move.change > 0 ? 'text-success' : 'text-danger'}`}>
                    {move.change > 0 ? `+${move.change}` : move.change}
                  </span>
                ),
              },
              {
                header: 'Why',
                cell: (move) => (
                  <>
                    {MOVE_LABEL[move.kind]}
                    <p className="text-xs text-text-muted">{move.reason}</p>
                  </>
                ),
              },
              { header: 'When', cell: (move) => formatDateTime(move.at) },
            ]}
          />
        </Panel>
      </div>
    </div>
  );
}
