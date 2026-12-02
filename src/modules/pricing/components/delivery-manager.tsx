'use client';

import { Gift, IndianRupee, MapPin, Plus, Truck } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { formatInr, parseRupees, toRupeeInput } from '@/shared/lib/format';
import { shopPaths } from '@nat/contracts/paths';
import type { DeliveryRules, ServiceArea } from '@nat/contracts/pricing';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { adminRequest, problemsOf } from '@/shared/lib/admin-client';
import { text } from '@/shared/lib/form-text';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField, TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { Records } from '@/shared/ui/records';
import { StatusBadge } from '@/shared/ui/status-badge';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';

/** A form handled in the page. */
const handle = (onValid: (data: FormData, form: HTMLFormElement) => void) => ({
  method: 'post' as const,
  onSubmit: (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onValid(new FormData(event.currentTarget), event.currentTarget);
  },
});

const PIN = /^[1-9]\d{5}$/;

interface DeliveryManagerProps {
  areas: ServiceArea[];
  rules: DeliveryRules;
  /** Orders ready to go out, composed by the page from the orders module. */
  queue: ReactNode;
  waiting: number;
}

export function DeliveryManager({ areas: initialAreas, rules: initialRules, queue, waiting }: DeliveryManagerProps) {
  const [areas, setAreas] = useState(initialAreas);
  const [rules, setRules] = useState(initialRules);
  const [freeOn, setFreeOn] = useState(initialRules.freeAbovePaise !== null);
  const [addError, setAddError] = useState<string | null>(null);
  const [rulesError, setRulesError] = useState<string | null>(null);
  const [check, setCheck] = useState<{ pin: string; result: string } | null>(null);
  const [flash, showFlash] = useFlash();

  const router = useRouter();
  const [problems, setProblems] = useState<string[]>([]);

  /** Saves on the server; the list shows what the server stored. */
  const run = async (work: () => Promise<void>, done: string): Promise<boolean> => {
    setProblems([]);
    try {
      await work();
      showFlash(done);
      router.refresh();
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    }
  };
  const areaBody = (area: ServiceArea, change: Partial<ServiceArea> = {}) => {
    const next = { ...area, ...change };
    return { pinCode: next.pinCode, city: next.city, chargePaise: next.chargePaise, isActive: next.isActive };
  };
  const saveArea = (area: ServiceArea, change: Partial<ServiceArea>, done: string) =>
    run(async () => {
      const saved = await adminRequest<ServiceArea>(shopPaths.admin.serviceArea(area.id), { method: 'PUT', body: areaBody(area, change) });
      setAreas((list) => list.map((item) => (item.id === saved.id ? saved : item)));
    }, done);

  const active = areas.filter((item) => item.isActive);
  const charges = active.map((item) => item.chargePaise);
  const chargeRange =
    charges.length === 0
      ? '—'
      : Math.min(...charges) === Math.max(...charges)
        ? formatInr(Math.min(...charges))
        : `${formatInr(Math.min(...charges))} to ${formatInr(Math.max(...charges))}`;

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards>
        <SummaryCard icon={Truck} label="Waiting to go out" value={waiting} note="Ready or on the way" />
        <SummaryCard icon={MapPin} label="PIN codes served" value={`${active.length} of ${areas.length}`} note={active.length === areas.length ? 'All delivering' : `${areas.length - active.length} paused`} />
        <SummaryCard icon={IndianRupee} label="Delivery charge" value={chargeRange} note="Across served areas" />
        <SummaryCard
          icon={Gift}
          label="Free delivery"
          value={rules.freeAbovePaise === null ? 'Off' : `From ${formatInr(rules.freeAbovePaise)}`}
          note="By order value"
        />
      </SummaryCards>
      <Flash message={flash} />
      {problems.length > 0 && (
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 p-4 text-sm text-danger">
          {problems.map((item) => (
            <p key={item}>{item}</p>
          ))}
        </div>
      )}
      <Panel title="Waiting to go out" description="Open an order to add tracking details or mark it delivered." flush>
        {queue}
      </Panel>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel
          title="Service areas"
          description="These PIN codes have a fixed charge shown at checkout. For every other address, in India or abroad, you add the charge on the order. Codes marked sample are placeholders: confirm the real list before launch."
          flush
        >
          <form
            {...handle((data, form) => {
              const pin = text(data, 'pin');
              const city = text(data, 'city');
              const amount = parseRupees(data.get('charge'));
              if (!PIN.test(pin)) return setAddError('Enter a 6-digit PIN code.');
              if (areas.some((item) => item.pinCode === pin)) return setAddError(`${pin} is already in the list.`);
              if (!city) return setAddError('Enter the city or area.');
              if (amount === null) return setAddError('Enter the delivery charge in rupees, or 0.');
              setAddError(null);
              void run(async () => {
                const added = await adminRequest<ServiceArea>(shopPaths.admin.serviceAreas, {
                  method: 'POST',
                  body: { pinCode: pin, city, chargePaise: amount, isActive: true },
                });
                setAreas((list) => [...list, added].sort((a, b) => a.pinCode.localeCompare(b.pinCode)));
                form.reset();
              }, `${pin} added`);
            })}
            noValidate
            className="grid gap-3 border-b border-border bg-surface-muted/40 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-start"
          >
            <TextField label="New PIN code" name="pin" required inputMode="numeric" maxLength={6} error={addError} />
            <TextField label="City or area" name="city" required />
            <TextField label="Charge (₹)" name="charge" required inputMode="decimal" />
            <div className="lg:pt-6">
              <button type="submit" className={buttonClass('primary', 'whitespace-nowrap')}>
                <Plus aria-hidden className="size-4" />
                Add PIN code
              </button>
            </div>
          </form>
          <Records
            caption="Service areas by PIN code"
            rows={areas}
            rowKey={(area) => area.id}
            minWidth="34rem"
            columns={[
              {
                header: 'Area',
                cell: (area) => (
                  <>
                    <span className="font-mono font-semibold">{area.pinCode}</span>
                    <p className="text-xs text-text-muted">{area.city}</p>
                  </>
                ),
              },
              {
                header: 'Charge (₹)',
                cell: (area) => (
                  <form
                    {...handle((data) => {
                      const amount = parseRupees(data.get('charge'));
                      if (amount === null) return;
                      void saveArea(area, { chargePaise: amount }, `${area.pinCode} now costs ${amount === 0 ? 'nothing' : formatInr(amount)}`);
                    })}
                    className="flex items-center justify-end gap-2 md:justify-start"
                  >
                    <TextField
                      label={`Delivery charge for ${area.pinCode} in rupees`}
                      hideLabel
                      name="charge"
                      inputMode="decimal"
                      defaultValue={toRupeeInput(area.chargePaise)}
                      className="w-24"
                    />
                    <button type="submit" className={buttonClass('quiet')}>
                      Save<span className="sr-only"> charge for {area.pinCode}</span>
                    </button>
                  </form>
                ),
              },
              {
                header: 'State',
                cell: (area) => (
                  <StatusBadge tone={area.isActive ? 'success' : 'neutral'}>{area.isActive ? 'Delivering' : 'Paused'}</StatusBadge>
                ),
              },
              {
                header: 'Change',
                action: true,
                cell: (area) => (
                  <>
                    <button
                      type="button"
                      className={buttonClass('secondary')}
                      onClick={() => void saveArea(area, { isActive: !area.isActive }, `${area.pinCode} ${area.isActive ? 'paused' : 'delivering again'}`)}
                    >
                      {area.isActive ? 'Pause' : 'Resume'}
                      <span className="sr-only"> {area.pinCode}</span>
                    </button>
                    <ConfirmDialog
                      trigger={
                        <>
                          Remove<span className="sr-only"> {area.pinCode}</span>
                        </>
                      }
                      triggerVariant="quiet"
                      danger
                      title={`Remove PIN code ${area.pinCode}?`}
                      description="Customers there can no longer check out. Orders already placed are not affected."
                      confirmLabel="Remove"
                      onConfirm={() =>
                        void run(async () => {
                          await adminRequest(shopPaths.admin.serviceArea(area.id), { method: 'DELETE' });
                          setAreas((list) => list.filter((item) => item.id !== area.id));
                        }, `${area.pinCode} removed`)
                      }
                    />
                  </>
                ),
              },
            ]}
          />
        </Panel>

        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Check a PIN code" description="See what a customer would be charged.">
            <form
              {...handle((data) => {
                const pin = text(data, 'pin');
                const area = areas.find((item) => item.pinCode === pin && item.isActive);
                if (!PIN.test(pin)) return setCheck({ pin, result: 'That is not a 6-digit PIN code.' });
                if (!area) return setCheck({ pin, result: `No fixed charge: you add it after the order. The customer sees: “${rules.notServiceableMessage}”` });
                const free = rules.freeAbovePaise ? ` Free for orders from ${formatInr(rules.freeAbovePaise)}.` : '';
                setCheck({ pin, result: `Served (${area.city}). Delivery ${formatInr(area.chargePaise)}.${free}` });
              })}
              noValidate
              className="flex flex-wrap items-end gap-2"
            >
              <TextField label="PIN code" name="pin" required inputMode="numeric" maxLength={6} className="w-40" />
              <button type="submit" className={buttonClass('secondary')}>
                Check
              </button>
            </form>
            <p role="status" className="mt-3 text-sm">
              {check && (
                <>
                  <strong>{check.pin}:</strong> {check.result}
                </>
              )}
            </p>
          </Panel>

          <Panel title="Delivery rules" description="Order of precedence: your change on an order, an offer, a product's free-delivery flag, this order value, then the area charge.">
            <form
              {...handle((data) => {
                const amount = freeOn ? parseRupees(data.get('freeAbove')) : null;
                if (freeOn && (amount === null || amount === 0)) return setRulesError('Enter the order value in rupees.');
                setRulesError(null);
                void run(async () => {
                  setRules(
                    await adminRequest<DeliveryRules>(shopPaths.admin.deliveryRules, {
                      method: 'PUT',
                      body: { freeAbovePaise: amount, notServiceableMessage: text(data, 'message') },
                    }),
                  );
                }, 'Delivery rules saved');
              })}
              noValidate
              className="flex flex-col gap-4"
            >
              <CheckboxField label="Free delivery above an order value" checked={freeOn} onChange={(event) => setFreeOn(event.target.checked)} />
              {freeOn && (
                <TextField
                  label="Free from (₹)"
                  name="freeAbove"
                  required
                  inputMode="decimal"
                  defaultValue={rules.freeAbovePaise ? toRupeeInput(rules.freeAbovePaise) : ''}
                  error={rulesError}
                />
              )}
              <TextAreaField
                label="Message for addresses without a fixed charge"
                name="message"
                required
                defaultValue={rules.notServiceableMessage}
              />
              <div>
                <button type="submit" className={buttonClass('primary')}>
                  Save rules
                </button>
              </div>
            </form>
          </Panel>
        </div>
      </div>
    </div>
  );
}
