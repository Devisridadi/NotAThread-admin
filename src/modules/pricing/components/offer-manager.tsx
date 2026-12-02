'use client';

import { CalendarClock, CircleCheck, History, PauseCircle, Plus, Tags } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatInr, parseRupees, plural, toRupeeInput } from '@/shared/lib/format';
import { shopPaths } from '@nat/contracts/paths';
import type { Promotion, PromotionKind } from '@nat/contracts/pricing';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { adminRequest, problemsOf } from '@/shared/lib/admin-client';
import { text } from '@/shared/lib/preview-submit';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField, type Choice, SelectField, TextField } from '@/shared/ui/form-field';
import { ListCard } from '@/shared/ui/list-card';
import { Panel } from '@/shared/ui/panel';
import { Records } from '@/shared/ui/records';
import { StageCards } from '@/shared/ui/stage-cards';
import { StatusBadge, type BadgeTone } from '@/shared/ui/status-badge';

/** What the server stores for an offer (everything but its counters). */
const toInput = (promo: Promotion) => ({
  name: promo.name,
  kind: promo.kind,
  code: promo.code,
  discountType: promo.discountType,
  value: promo.value,
  minOrderPaise: promo.minOrderPaise,
  maxDiscountPaise: promo.maxDiscountPaise,
  startsAt: promo.startsAt,
  endsAt: promo.endsAt,
  usageLimit: promo.usageLimit,
  perCustomerLimit: promo.perCustomerLimit,
  isActive: promo.isActive,
  stackable: promo.stackable,
  showOnLanding: promo.showOnLanding,
  showOnHome: promo.showOnHome,
  collectionIds: promo.collectionIds,
});

const KIND: Record<PromotionKind, string> = {
  coupon: 'Coupon code',
  automatic: 'Automatic discount',
  first_order: 'First-order discount',
  festival: 'Festival or seasonal',
  free_delivery: 'Free delivery',
};

type State = 'live' | 'scheduled' | 'ended' | 'paused';

const STATE: Record<State, { label: string; tone: BadgeTone }> = {
  live: { label: 'Live', tone: 'success' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  ended: { label: 'Ended', tone: 'neutral' },
  paused: { label: 'Paused', tone: 'warning' },
};

function stateOf(promo: Promotion, now: string): State {
  if (!promo.isActive) return 'paused';
  if (promo.startsAt > now) return 'scheduled';
  if ((promo.endsAt && promo.endsAt < now) || (promo.usageLimit !== null && promo.usedCount >= promo.usageLimit)) return 'ended';
  return 'live';
}

function valueText(promo: Promotion): string {
  if (promo.discountType === 'free_delivery') return 'Free delivery';
  if (promo.discountType === 'percent')
    return `${promo.value}% off${promo.maxDiscountPaise ? ` (up to ${formatInr(promo.maxDiscountPaise)})` : ''}`;
  return `${formatInr(promo.value)} off`;
}

const dateInput = (iso: string | null) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');

interface OfferManagerProps {
  promotions: Promotion[];
  collections: Choice[];
}

export function OfferManager({ promotions: initial, collections }: OfferManagerProps) {
  const [promos, setPromos] = useState(initial);
  const [filter, setFilter] = useState<'all' | State>('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [kind, setKind] = useState<PromotionKind>('coupon');
  const [discountType, setDiscountType] = useState<Promotion['discountType']>('fixed');
  const [errors, setErrors] = useState<string[]>([]);
  const [flash, showFlash] = useFlash();
  const [now] = useState(() => new Date().toISOString());
  const router = useRouter();

  /** Saves on the server; the list then shows the offer as the server stored it. */
  const save = async (promo: Promotion, isNew: boolean, done: string): Promise<boolean> => {
    try {
      const saved = isNew
        ? await adminRequest<Promotion>(shopPaths.admin.promotions, { method: 'POST', body: toInput(promo) })
        : await adminRequest<Promotion>(shopPaths.admin.promotion(promo.id), { method: 'PUT', body: toInput(promo) });
      setPromos((list) => (isNew ? [saved, ...list] : list.map((item) => (item.id === saved.id ? saved : item))));
      setErrors([]);
      showFlash(done);
      router.refresh();
      return true;
    } catch (error) {
      setErrors(problemsOf(error));
      return false;
    }
  };

  const current = editing && editing !== 'new' ? (promos.find((item) => item.id === editing) ?? null) : null;
  const count = (state: State) => promos.filter((item) => stateOf(item, now) === state).length;
  const visible = promos.filter((item) => {
    if (filter !== 'all' && stateOf(item, now) !== filter) return false;
    const q = query.trim().toLowerCase();
    return !q || `${item.name} ${item.code ?? ''} ${KIND[item.kind]}`.toLowerCase().includes(q);
  });

  const open = (id: string | 'new') => {
    const promo = promos.find((item) => item.id === id);
    setEditing(id);
    setKind(promo?.kind ?? 'coupon');
    setDiscountType(promo?.discountType ?? 'fixed');
    setErrors([]);
    window.setTimeout(() => document.getElementById('offer-form')?.scrollIntoView({ block: 'start' }), 0);
  };

  return (
    <div className="flex flex-col gap-6">
      <StageCards<'all' | State>
        label="Show offers by state"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All offers', hint: 'Every offer', icon: Tags, count: promos.length },
          { value: 'live', label: 'Live', hint: 'Working now', icon: CircleCheck, count: count('live') },
          { value: 'scheduled', label: 'Scheduled', hint: 'Starts later', icon: CalendarClock, count: count('scheduled') },
          { value: 'paused', label: 'Paused', hint: 'Turned off by you', icon: PauseCircle, count: count('paused') },
          { value: 'ended', label: 'Ended', hint: 'Date or uses finished', icon: History, count: count('ended') },
        ]}
      />
      <Flash message={flash} />
      {editing && (
        <div id="offer-form" className="scroll-mt-4">
          <Panel title={current ? `Edit ${current.name}` : 'New offer'}>
            <form
              key={editing}
              method="post"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                const problems: string[] = [];
                const name = text(data, 'name');
                const code = text(data, 'code').toUpperCase();
                const starts = text(data, 'starts');
                const ends = text(data, 'ends');
                const minOrder = parseRupees(data.get('minOrder') || '0');
                const maxDiscount = text(data, 'maxDiscount') ? parseRupees(data.get('maxDiscount')) : null;
                const usage = text(data, 'usage');
                const perCustomer = text(data, 'perCustomer');
                let value = 0;
                if (!name) problems.push('Give the offer a name.');
                if (kind === 'coupon' && !/^[A-Z0-9]{4,20}$/.test(code)) problems.push('Coupon codes use 4 to 20 letters or numbers.');
                if (kind === 'coupon' && promos.some((item) => item.code === code && item.id !== current?.id))
                  problems.push('Another offer already uses that code.');
                if (discountType === 'percent') {
                  value = Number(text(data, 'value'));
                  if (!Number.isInteger(value) || value < 1 || value > 90) problems.push('A percentage must be a whole number from 1 to 90.');
                } else if (discountType === 'fixed') {
                  value = parseRupees(data.get('value')) ?? 0;
                  if (value <= 0) problems.push('Enter the discount in rupees.');
                }
                if (!starts) problems.push('Choose a start date.');
                if (ends && starts && ends < starts) problems.push('The end date must be after the start date.');
                if (minOrder === null) problems.push('Minimum order must be a rupee amount.');
                if (usage && !/^\d+$/.test(usage)) problems.push('Total uses must be a whole number.');
                if (perCustomer && !/^\d+$/.test(perCustomer)) problems.push('Uses per customer must be a whole number.');
                setErrors(problems);
                if (problems.length > 0) return;
                const promo: Promotion = {
                  id: current?.id ?? `promo-new-${Date.now()}`,
                  name,
                  kind,
                  code: kind === 'coupon' ? code : null,
                  discountType: kind === 'free_delivery' ? 'free_delivery' : discountType,
                  value,
                  minOrderPaise: minOrder ?? 0,
                  maxDiscountPaise: discountType === 'percent' ? maxDiscount : null,
                  startsAt: new Date(`${starts}T00:00:00+05:30`).toISOString(),
                  endsAt: ends ? new Date(`${ends}T23:59:00+05:30`).toISOString() : null,
                  usageLimit: usage ? Number(usage) : null,
                  perCustomerLimit: kind === 'first_order' ? 1 : perCustomer ? Number(perCustomer) : null,
                  usedCount: current?.usedCount ?? 0,
                  isActive: data.get('active') === 'on',
                  stackable: data.get('stackable') === 'on',
                  showOnLanding: data.get('landing') === 'on',
                  showOnHome: data.get('home') === 'on',
                  collectionIds: data.getAll('collections').map(String),
                  isSample: current?.isSample ?? false,
                };
                void save(promo, !current, `${name} saved`).then((ok) => {
                  if (ok) setEditing(null);
                });
              }}
              noValidate
              className="flex flex-col gap-5"
            >
              {errors.length > 0 && (
                <ul role="alert" className="list-disc rounded-xl border border-danger/40 bg-danger/5 py-3 pl-8 pr-4 text-sm text-danger">
                  {errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}
              <div className="grid gap-3 md:grid-cols-3">
                <TextField label="Name" name="name" required defaultValue={current?.name} hint="Customers see this name" />
                <SelectField
                  label="Kind"
                  name="kind"
                  value={kind}
                  onChange={(event) => {
                    const next = event.target.value as PromotionKind;
                    setKind(next);
                    if (next === 'free_delivery') setDiscountType('free_delivery');
                    else if (discountType === 'free_delivery') setDiscountType('fixed');
                  }}
                  options={Object.entries(KIND).map(([value, label]) => ({ value, label }))}
                />
                {kind === 'coupon' && (
                  <TextField
                    label="Coupon code"
                    name="code"
                    required
                    defaultValue={current?.code ?? ''}
                    className="[&_input]:font-mono [&_input]:uppercase"
                  />
                )}
              </div>
              {kind !== 'free_delivery' && (
                <div className="grid gap-3 md:grid-cols-3">
                  <SelectField
                    label="Discount"
                    value={discountType}
                    onChange={(event) => setDiscountType(event.target.value as Promotion['discountType'])}
                    options={[
                      { value: 'fixed', label: 'Fixed amount' },
                      { value: 'percent', label: 'Percentage' },
                    ]}
                  />
                  <TextField
                    label={discountType === 'percent' ? 'Percent off' : 'Amount off (₹)'}
                    name="value"
                    required
                    inputMode="decimal"
                    defaultValue={
                      current && current.discountType === discountType
                        ? discountType === 'percent'
                          ? String(current.value)
                          : toRupeeInput(current.value)
                        : ''
                    }
                  />
                  {discountType === 'percent' && (
                    <TextField
                      label="Largest discount (₹)"
                      name="maxDiscount"
                      inputMode="decimal"
                      defaultValue={current?.maxDiscountPaise ? toRupeeInput(current.maxDiscountPaise) : ''}
                    />
                  )}
                </div>
              )}
              <div className="grid gap-3 md:grid-cols-4">
                <TextField label="Starts" name="starts" type="date" required defaultValue={dateInput(current?.startsAt ?? now)} />
                <TextField label="Ends" name="ends" type="date" defaultValue={dateInput(current?.endsAt ?? null)} hint="Leave empty for no end" />
                <TextField
                  label="Minimum order (₹)"
                  name="minOrder"
                  inputMode="decimal"
                  defaultValue={current ? toRupeeInput(current.minOrderPaise) : '0'}
                />
                <TextField
                  label="Total uses"
                  name="usage"
                  inputMode="numeric"
                  defaultValue={current?.usageLimit?.toString() ?? ''}
                  hint="Empty for no limit"
                />
                {kind !== 'first_order' && (
                  <TextField
                    label="Uses per customer"
                    name="perCustomer"
                    inputMode="numeric"
                    defaultValue={current?.perCustomerLimit?.toString() ?? ''}
                  />
                )}
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">
                  Collections <span className="font-normal text-text-muted">(none ticked means all)</span>
                </legend>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {collections.map((item) => (
                    <CheckboxField
                      key={item.value}
                      label={item.label}
                      name="collections"
                      value={item.value}
                      defaultChecked={current?.collectionIds.includes(item.value)}
                    />
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-3 md:grid-cols-2">
                <CheckboxField label="Turned on" name="active" defaultChecked={current?.isActive ?? true} />
                <CheckboxField
                  label="Works with other discounts"
                  name="stackable"
                  defaultChecked={current?.stackable ?? true}
                  hint="Untick to stop a coupon being added on top of an automatic discount."
                />
                <CheckboxField label="Show on the landing page" name="landing" defaultChecked={current?.showOnLanding} />
                <CheckboxField label="Show on the customer home page" name="home" defaultChecked={current?.showOnHome} />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={buttonClass('primary')}>
                  Save offer
                </button>
                <button type="button" className={buttonClass('secondary')} onClick={() => setEditing(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </Panel>
        </div>
      )}
      <ListCard
        label="Offers"
        search={{ label: 'Search offers', value: query, onChange: setQuery, placeholder: 'Name, code or kind' }}
        actions={
          <button type="button" className={buttonClass('primary', 'whitespace-nowrap')} onClick={() => open('new')}>
            <Plus aria-hidden className="size-4" />
            New offer
          </button>
        }
        summary={
          <>
            Showing <strong className="text-text">{plural(visible.length, 'offer')}</strong>. Automatic discounts apply first,
            then one coupon per order.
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
          <EmptyState title="No offers here">Try another card, or clear the search.</EmptyState>
        ) : (
          <Records
            caption="Offers and promotions"
            rows={visible}
            rowKey={(promo) => promo.id}
            minWidth="58rem"
            columns={[
              {
                header: 'Offer',
                cell: (promo) => (
                  <>
                    <span className="font-semibold">{promo.name}</span>
                    <p className="text-xs text-text-muted">
                      {KIND[promo.kind]}
                      {promo.code && (
                        <>
                          {' · '}
                          <code className="font-mono font-semibold text-brand">{promo.code}</code>
                        </>
                      )}
                    </p>
                  </>
                ),
              },
              {
                header: 'Gives',
                cell: (promo) => (
                  <>
                    <span className="font-semibold">{valueText(promo)}</span>
                    {promo.minOrderPaise > 0 && <p className="text-xs text-text-muted">Orders from {formatInr(promo.minOrderPaise)}</p>}
                  </>
                ),
              },
              {
                header: 'Dates',
                cell: (promo) => (
                  <>
                    <span className="whitespace-nowrap">{formatDate(promo.startsAt)}</span>
                    <p className="whitespace-nowrap text-xs text-text-muted">
                      {promo.endsAt ? `to ${formatDate(promo.endsAt)}` : 'No end date'}
                    </p>
                  </>
                ),
              },
              {
                header: 'Used',
                align: 'right',
                cell: (promo) => `${promo.usedCount}${promo.usageLimit !== null ? ` of ${promo.usageLimit}` : ''}`,
              },
              {
                header: 'Shown on',
                cell: (promo) =>
                  [promo.showOnLanding && 'Landing', promo.showOnHome && 'Home'].filter(Boolean).join(', ') || 'Not shown',
              },
              {
                header: 'State',
                cell: (promo) => {
                  const state = stateOf(promo, now);
                  return <StatusBadge tone={STATE[state].tone}>{STATE[state].label}</StatusBadge>;
                },
              },
              {
                header: 'Change',
                action: true,
                cell: (promo) => (
                  <>
                    <button type="button" className={buttonClass('secondary')} onClick={() => open(promo.id)}>
                      Edit<span className="sr-only"> {promo.name}</span>
                    </button>
                    <button
                      type="button"
                      className={buttonClass('quiet')}
                      onClick={() => void save({ ...promo, isActive: !promo.isActive }, false, `${promo.name} ${promo.isActive ? 'paused' : 'turned on'}`)}
                    >
                      {promo.isActive ? 'Pause' : 'Turn on'}
                      <span className="sr-only"> {promo.name}</span>
                    </button>
                  </>
                ),
              },
            ]}
          />
        )}
      </ListCard>
    </div>
  );
}
