'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime, formatInr, nowIso, parseRupees } from '@/shared/lib/format';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { buttonClass } from '@/shared/ui/button-styles';
import { Flash, useFlash } from '@/shared/ui/flash';
import { SelectField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StatGrid, StatTile } from '@/shared/ui/stat-tile';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Table, Td, Th } from '@/shared/ui/table';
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

/** Quantities can be fractions (0.6 kg of yarn), so they are shown with up to two decimals. */
const qty = (value: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);

export function MaterialRegister({ materials: initial, moves: initialMoves }: { materials: Material[]; moves: MaterialMove[] }) {
  const [materials, setMaterials] = useState(initial);
  const [moves, setMoves] = useState(initialMoves);
  const [error, setError] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [flash, showFlash] = useFlash();

  const name = (id: string) => materials.find((item) => item.id === id)?.name ?? id;
  const stockValue = materials.reduce((sum, item) => sum + Math.round(item.onHand * item.costPerUnitPaise), 0);
  const spentThisMonth = moves
    .filter((move) => move.kind === 'purchase' && move.at.startsWith(new Date().toISOString().slice(0, 7)))
    .reduce((sum, move) => sum + (move.costPaise ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <StatGrid>
        <StatTile label="Materials" value={materials.length} />
        <StatTile label="Need reordering" value={materials.filter((item) => item.onHand <= item.reorderAt).length} />
        <StatTile label="Value in store" value={formatInr(stockValue)} note="At the last cost" />
        <StatTile label="Bought this month" value={formatInr(spentThisMonth)} />
      </StatGrid>
      <Flash message={flash} />

      <Panel title="Register" flush>
        <Table caption="Materials" minWidth="50rem">
          <thead>
            <tr>
              <Th>Material</Th>
              <Th>Type</Th>
              <Th className="text-right">In store</Th>
              <Th className="text-right">Reorder at</Th>
              <Th className="text-right">Cost per unit</Th>
              <Th>Supplier</Th>
            </tr>
          </thead>
          <tbody>
            {materials.map((item) => (
              <tr key={item.id}>
                <Td>
                  <span className="font-semibold">{item.name}</span>
                  {item.onHand <= item.reorderAt && (
                    <span className="ml-2">
                      <StatusBadge tone="warning">Reorder</StatusBadge>
                    </span>
                  )}
                </Td>
                <Td>{CATEGORY[item.category]}</Td>
                <Td className="text-right tabular-nums">
                  {qty(item.onHand)} {item.unit}
                </Td>
                <Td className="text-right tabular-nums">
                  {qty(item.reorderAt)} {item.unit}
                </Td>
                <Td className="text-right tabular-nums">{formatInr(item.costPerUnitPaise)}</Td>
                <Td>{item.supplier ?? '—'}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Record a purchase or use">
          <form
            {...previewSubmit((data, form) => {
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
              setError(null);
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
              form.reset();
              showFlash(`${MOVE[kind]} ${qty(amount)} ${material.unit} of ${material.name}`);
            })}
            noValidate
            className="grid gap-3 sm:grid-cols-2"
          >
            <SelectField
              label="Material"
              name="material"
              className="sm:col-span-2"
              options={materials.map((item) => ({ value: item.id, label: `${item.name} (${item.unit})` }))}
            />
            <SelectField label="What happened" name="kind" options={Object.entries(MOVE).map(([value, label]) => ({ value, label }))} />
            <TextField label="Quantity" name="amount" required inputMode="decimal" error={error} />
            <TextField label="Total cost (₹)" name="cost" inputMode="decimal" hint="Only for purchases" />
            <TextField label="For order" name="order" placeholder="NAT-2611-0010" hint="Only for use on an order" />
            <TextField label="Note" name="note" className="sm:col-span-2" />
            <div>
              <button type="submit" className={buttonClass('primary')}>
                Save
              </button>
            </div>
          </form>
        </Panel>

        <Panel title="Add a material">
          <form
            {...previewSubmit((data, form) => {
              const label = text(data, 'name');
              const reorderAt = Number(text(data, 'reorder'));
              const cost = parseRupees(data.get('cost'));
              if (!label) return setAddError('Enter a name.');
              if (!Number.isFinite(reorderAt) || reorderAt < 0) return setAddError('Reorder level must be 0 or more.');
              if (cost === null) return setAddError('Enter the cost per unit in rupees.');
              setAddError(null);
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
              form.reset();
              showFlash(`${label} added. Record a purchase to put it in store.`);
            })}
            noValidate
            className="grid gap-3 sm:grid-cols-2"
          >
            <TextField label="Name" name="name" required className="sm:col-span-2" error={addError} />
            <SelectField label="Type" name="category" options={Object.entries(CATEGORY).map(([value, label]) => ({ value, label }))} />
            <SelectField label="Unit" name="unit" options={UNITS.map((unit) => ({ value: unit, label: unit }))} />
            <TextField label="Reorder at" name="reorder" required inputMode="decimal" defaultValue="1" />
            <TextField label="Cost per unit (₹)" name="cost" required inputMode="decimal" />
            <TextField label="Supplier" name="supplier" className="sm:col-span-2" />
            <div>
              <button type="submit" className={buttonClass('secondary')}>
                <Plus aria-hidden className="size-4" />
                Add material
              </button>
            </div>
          </form>
        </Panel>
      </div>

      <Panel title="Material history" flush>
        <Table caption="Material purchases and use" minWidth="44rem">
          <thead>
            <tr>
              <Th>When</Th>
              <Th>Material</Th>
              <Th>What</Th>
              <Th className="text-right">Change</Th>
              <Th className="text-right">Cost</Th>
              <Th>Order or note</Th>
            </tr>
          </thead>
          <tbody>
            {moves.map((move) => (
              <tr key={move.id}>
                <Td className="whitespace-nowrap">{formatDateTime(move.at)}</Td>
                <Td>{name(move.materialId)}</Td>
                <Td>{MOVE[move.kind]}</Td>
                <Td className={`text-right font-semibold tabular-nums ${move.change > 0 ? 'text-success' : 'text-danger'}`}>
                  {move.change > 0 ? `+${qty(move.change)}` : qty(move.change)}
                </Td>
                <Td className="text-right tabular-nums">{move.costPaise === null ? '—' : formatInr(move.costPaise)}</Td>
                <Td>{[move.orderRef, move.note].filter(Boolean).join(' · ') || '—'}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Panel>
    </div>
  );
}
