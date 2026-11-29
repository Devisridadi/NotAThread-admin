'use client';

import { CircleCheck, Layers, Plus, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatDateTime, formatInr, nowIso, parseRupees, plural } from '@/shared/lib/format';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { Flash, useFlash } from '@/shared/ui/flash';
import { SelectField, TextField } from '@/shared/ui/form-field';
import { ListCard } from '@/shared/ui/list-card';
import { Panel } from '@/shared/ui/panel';
import { Records } from '@/shared/ui/records';
import { StageCards } from '@/shared/ui/stage-cards';
import { StatusBadge } from '@/shared/ui/status-badge';
import type { Material, MaterialMove } from '../services/inventory.service';

const CATEGORY: Record<Material['category'], string> = {
  yarn: 'Yarn',
  backing: 'Backing cloth',
  frame: 'Frames',
  adhesive: 'Glue',
  packaging: 'Packaging',
  other: 'Other',
};

const MOVE: Record<MaterialMove['kind'], string> = {
  purchase: 'Bought',
  usage: 'Used',
  wastage: 'Wasted',
  correction: 'Correction',
};

const UNITS: Material['unit'][] = ['kg', 'm', 'sq m', 'piece', 'litre'];

type Filter = 'all' | 'reorder' | 'enough';
type Sort = 'urgent' | 'name' | 'value';
/** Which form is open: recording a movement (for a material, if chosen) or adding a material. */
type OpenForm = { kind: 'move'; materialId?: string } | { kind: 'add' } | null;

/** Quantities can be fractions (0.6 kg of yarn), so they are shown with up to two decimals. */
const qty = (value: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);
const needsReorder = (item: Material) => item.onHand <= item.reorderAt;
const worth = (item: Material) => Math.round(item.onHand * item.costPerUnitPaise);

export function MaterialRegister({ materials: initial, moves: initialMoves }: { materials: Material[]; moves: MaterialMove[] }) {
  const [materials, setMaterials] = useState(initial);
  const [moves, setMoves] = useState(initialMoves);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('urgent');
  const [open, setOpen] = useState<OpenForm>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, showFlash] = useFlash();
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    formRef.current?.scrollIntoView({ block: 'nearest' });
    formRef.current?.querySelector<HTMLElement>('input, select')?.focus({ preventScroll: true });
  }, [open]);

  const show = (next: OpenForm) => {
    setError(null);
    setOpen(next);
  };

  const name = (id: string) => materials.find((item) => item.id === id)?.name ?? id;
  const low = materials.filter(needsReorder).length;
  const stockValue = materials.reduce((sum, item) => sum + worth(item), 0);
  const spentThisMonth = moves
    .filter((move) => move.kind === 'purchase' && move.at.startsWith(new Date().toISOString().slice(0, 7)))
    .reduce((sum, move) => sum + (move.costPaise ?? 0), 0);

  const visible = materials
    .filter((item) => {
      if (filter === 'reorder' && !needsReorder(item)) return false;
      if (filter === 'enough' && needsReorder(item)) return false;
      const q = query.trim().toLowerCase();
      return !q || `${item.name} ${CATEGORY[item.category]} ${item.supplier ?? ''}`.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'value') return worth(b) - worth(a);
      // How much is left compared with the reorder level; the emptiest first.
      return a.onHand / (a.reorderAt || 1) - b.onHand / (b.reorderAt || 1);
    });

  return (
    <div className="flex flex-col gap-6">
      <StageCards<Filter>
        label="Show materials"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All materials', hint: `${formatInr(stockValue)} in store`, icon: Layers, count: materials.length },
          { value: 'reorder', label: 'Need reordering', hint: 'At or below the level', icon: TriangleAlert, count: low, alert: low > 0 },
          { value: 'enough', label: 'Enough in store', hint: `${formatInr(spentThisMonth)} bought this month`, icon: CircleCheck, count: materials.length - low },
        ]}
      />
      <Flash message={flash} />

      {open && (
        <div ref={formRef}>
          {open.kind === 'move' ? (
            <Panel title="Record a purchase or use">
              <form
                key={open.materialId ?? 'any'}
                {...previewSubmit((data) => {
                  const materialId = text(data, 'material');
                  const kind = text(data, 'kind') as MaterialMove['kind'];
                  const amount = Number(text(data, 'amount'));
                  const material = materials.find((item) => item.id === materialId);
                  if (!material) return;
                  if (!Number.isFinite(amount) || amount <= 0) return setError('Enter a quantity above 0, such as 0.5.');
                  const change = kind === 'purchase' ? amount : kind === 'correction' ? amount : -amount;
                  if (material.onHand + change < 0) return setError(`Only ${qty(material.onHand)} ${material.unit} in store.`);
                  const cost = kind === 'purchase' ? parseRupees(data.get('cost')) : null;
                  if (kind === 'purchase' && cost === null) return setError('Enter what the purchase cost in rupees.');
                  setMaterials((list) =>
                    list.map((item) =>
                      item.id === materialId
                        ? {
                            ...item,
                            onHand: Math.round((item.onHand + change) * 100) / 100,
                            costPerUnitPaise: cost ? Math.round(cost / amount) : item.costPerUnitPaise,
                          }
                        : item,
                    ),
                  );
                  setMoves((list) => [
                    {
                      id: `mm-${Date.now()}`,
                      at: nowIso(),
                      materialId,
                      change,
                      kind,
                      note: text(data, 'note') || null,
                      costPaise: cost,
                      orderRef: text(data, 'order') || null,
                    },
                    ...list,
                  ]);
                  show(null);
                  showFlash(`${MOVE[kind]} ${qty(amount)} ${material.unit} of ${material.name}`);
                })}
                noValidate
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
              >
                <SelectField
                  label="Material"
                  name="material"
                  defaultValue={open.materialId}
                  options={materials.map((item) => ({ value: item.id, label: `${item.name} (${item.unit})` }))}
                />
                <SelectField label="What happened" name="kind" options={Object.entries(MOVE).map(([value, label]) => ({ value, label }))} />
                <TextField label="Quantity" name="amount" required inputMode="decimal" error={error} />
                <TextField label="Total cost (₹)" name="cost" inputMode="decimal" hint="Only for purchases" />
                <TextField label="For order" name="order" placeholder="NAT-2611-0010" hint="Only for use on an order" />
                <TextField label="Note" name="note" />
                <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3">
                  <button type="submit" className={buttonClass('primary')}>
                    Save
                  </button>
                  <button type="button" className={buttonClass('secondary')} onClick={() => show(null)}>
                    Close
                  </button>
                </div>
              </form>
            </Panel>
          ) : (
            <Panel title="Add a material">
              <form
                {...previewSubmit((data) => {
                  const label = text(data, 'name');
                  const reorderAt = Number(text(data, 'reorder'));
                  const cost = parseRupees(data.get('cost'));
                  if (!label) return setError('Enter a name.');
                  if (!Number.isFinite(reorderAt) || reorderAt < 0) return setError('Reorder level must be 0 or more.');
                  if (cost === null) return setError('Enter the cost per unit in rupees.');
                  setMaterials((list) => [
                    ...list,
                    {
                      id: `mat-new-${Date.now()}`,
                      name: label,
                      category: text(data, 'category') as Material['category'],
                      unit: text(data, 'unit') as Material['unit'],
                      onHand: 0,
                      reorderAt,
                      costPerUnitPaise: cost,
                      supplier: text(data, 'supplier') || null,
                    },
                  ]);
                  show(null);
                  showFlash(`${label} added. Record a purchase to put it in store.`);
                })}
                noValidate
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
              >
                <TextField label="Name" name="name" required error={error} />
                <SelectField label="Type" name="category" options={Object.entries(CATEGORY).map(([value, label]) => ({ value, label }))} />
                <SelectField label="Unit" name="unit" options={UNITS.map((unit) => ({ value: unit, label: unit }))} />
                <TextField label="Reorder at" name="reorder" required inputMode="decimal" defaultValue="1" />
                <TextField label="Cost per unit (₹)" name="cost" required inputMode="decimal" />
                <TextField label="Supplier" name="supplier" />
                <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3">
                  <button type="submit" className={buttonClass('primary')}>
                    Add material
                  </button>
                  <button type="button" className={buttonClass('secondary')} onClick={() => show(null)}>
                    Close
                  </button>
                </div>
              </form>
            </Panel>
          )}
        </div>
      )}

      <ListCard
        label="Materials register"
        search={{ label: 'Search materials', value: query, onChange: setQuery, placeholder: 'Name, type or supplier' }}
        sort={{
          value: sort,
          onChange: setSort,
          options: [
            { value: 'urgent', label: 'Most urgent first' },
            { value: 'name', label: 'Name A to Z' },
            { value: 'value', label: 'Highest value' },
          ],
        }}
        actions={
          <>
            <button type="button" className={buttonClass('primary', 'whitespace-nowrap')} onClick={() => show({ kind: 'move' })}>
              Record purchase or use
            </button>
            <button type="button" className={buttonClass('secondary', 'whitespace-nowrap')} onClick={() => show({ kind: 'add' })}>
              <Plus aria-hidden className="size-4" />
              Add material
            </button>
          </>
        }
        summary={
          <>
            Showing <strong className="text-text">{plural(visible.length, 'material')}</strong>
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
          <EmptyState title="No materials match">Try another card, or clear the search.</EmptyState>
        ) : (
          <Records
            caption="Materials"
            rows={visible}
            rowKey={(item) => item.id}
            minWidth="52rem"
            columns={[
              {
                header: 'Material',
                cell: (item) => (
                  <>
                    <span className="font-semibold">{item.name}</span>
                    <p className="text-xs text-text-muted">
                      {CATEGORY[item.category]}
                      {item.supplier && ` · ${item.supplier}`}
                    </p>
                  </>
                ),
              },
              {
                header: 'In store',
                align: 'right',
                cell: (item) => (
                  <span className="text-lg font-semibold tabular-nums">
                    {qty(item.onHand)} {item.unit}
                  </span>
                ),
              },
              {
                header: 'Level',
                cell: (item) => (
                  <>
                    <StatusBadge tone={needsReorder(item) ? 'warning' : 'success'}>{needsReorder(item) ? 'Reorder' : 'Enough'}</StatusBadge>
                    <p className="mt-1 text-xs text-text-muted">
                      Reorder at {qty(item.reorderAt)} {item.unit}
                    </p>
                  </>
                ),
              },
              {
                header: 'Cost per unit',
                align: 'right',
                cell: (item) => (
                  <>
                    {formatInr(item.costPerUnitPaise)}
                    <p className="text-xs text-text-muted">{formatInr(worth(item))} in store</p>
                  </>
                ),
              },
              {
                header: 'Record',
                action: true,
                cell: (item) => (
                  <button type="button" className={buttonClass('secondary')} onClick={() => show({ kind: 'move', materialId: item.id })}>
                    Record<span className="sr-only"> for {item.name}</span>
                  </button>
                ),
              },
            ]}
          />
        )}
      </ListCard>

      <Panel title="Material history" description="What was bought, used and wasted." flush>
        <Records
          caption="Material purchases and use"
          rows={moves}
          rowKey={(move) => move.id}
          minWidth="44rem"
          columns={[
            { header: 'Material', cell: (move) => <span className="font-semibold">{name(move.materialId)}</span> },
            { header: 'What', cell: (move) => MOVE[move.kind] },
            {
              header: 'Change',
              align: 'right',
              cell: (move) => (
                <span className={`font-semibold ${move.change > 0 ? 'text-success' : 'text-danger'}`}>
                  {move.change > 0 ? `+${qty(move.change)}` : qty(move.change)}
                </span>
              ),
            },
            { header: 'Cost', align: 'right', cell: (move) => (move.costPaise === null ? '—' : formatInr(move.costPaise)) },
            { header: 'Order or note', cell: (move) => [move.orderRef, move.note].filter(Boolean).join(' · ') || '—' },
            { header: 'When', cell: (move) => formatDateTime(move.at) },
          ]}
        />
      </Panel>
    </div>
  );
}
