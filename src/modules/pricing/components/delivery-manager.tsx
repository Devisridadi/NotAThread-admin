'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { formatInr, parseRupees, toRupeeInput } from '@/shared/lib/format';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField, TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Table, Td, Th } from '@/shared/ui/table';
import type { DeliveryRules, ServiceArea } from '../services/pricing.service';

const PIN = /^[1-9]\d{5}$/;

export function DeliveryManager({ areas: initialAreas, rules: initialRules }: { areas: ServiceArea[]; rules: DeliveryRules }) {
  const [areas, setAreas] = useState(initialAreas);
  const [rules, setRules] = useState(initialRules);
  const [freeOn, setFreeOn] = useState(initialRules.freeAbovePaise !== null);
  const [addError, setAddError] = useState<string | null>(null);
  const [rulesError, setRulesError] = useState<string | null>(null);
  const [check, setCheck] = useState<{ pin: string; result: string } | null>(null);
  const [flash, showFlash] = useFlash();

  const patch = (id: string, change: Partial<ServiceArea>) =>
    setAreas((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));

  return (
    <div className="flex flex-col gap-6">
      <Flash message={flash} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Delivery rules" description="Order of precedence: your change on an order, an offer, a product's free-delivery flag, this order value, then the area charge.">
          <form
            {...previewSubmit((data) => {
              const amount = freeOn ? parseRupees(data.get('freeAbove')) : null;
              if (freeOn && (amount === null || amount === 0)) return setRulesError('Enter the order value in rupees.');
              setRulesError(null);
              setRules({ freeAbovePaise: amount, notServiceableMessage: text(data, 'message') });
              showFlash('Delivery rules saved');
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
              label="Message for PIN codes you do not serve"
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

        <Panel title="Check a PIN code" description="See what a customer would be charged.">
          <form
            {...previewSubmit((data) => {
              const pin = text(data, 'pin');
              const area = areas.find((item) => item.pinCode === pin && item.isActive);
              if (!PIN.test(pin)) return setCheck({ pin, result: 'That is not a 6-digit PIN code.' });
              if (!area) return setCheck({ pin, result: `Not served. The customer sees: “${rules.notServiceableMessage}”` });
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
      </div>

      <Panel title="Service areas" description="Customers can check out only to these PIN codes. Sample codes: confirm the real list before launch." flush>
        <Table caption="Service areas by PIN code" minWidth="40rem">
          <thead>
            <tr>
              <Th>PIN code</Th>
              <Th>City</Th>
              <Th>Delivery charge</Th>
              <Th>State</Th>
              <Th>
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {areas.map((area) => (
              <tr key={area.id}>
                <Td className="font-mono font-semibold">{area.pinCode}</Td>
                <Td>{area.city}</Td>
                <Td>
                  <form
                    {...previewSubmit((data) => {
                      const amount = parseRupees(data.get('charge'));
                      if (amount === null) return;
                      patch(area.id, { chargePaise: amount });
                      showFlash(`${area.pinCode} now costs ${amount === 0 ? 'nothing' : formatInr(amount)}`);
                    })}
                    className="flex items-center gap-2"
                  >
                    <TextField
                      label={`Delivery charge for ${area.pinCode} in rupees`}
                      hideLabel
                      name="charge"
                      inputMode="decimal"
                      defaultValue={toRupeeInput(area.chargePaise)}
                      className="w-28"
                    />
                    <button type="submit" className={buttonClass('quiet')}>
                      Save<span className="sr-only"> charge for {area.pinCode}</span>
                    </button>
                  </form>
                </Td>
                <Td>
                  <StatusBadge tone={area.isActive ? 'success' : 'neutral'}>{area.isActive ? 'Delivering' : 'Paused'}</StatusBadge>
                </Td>
                <Td className="whitespace-nowrap text-right">
                  <button
                    type="button"
                    className={buttonClass('quiet')}
                    onClick={() => {
                      patch(area.id, { isActive: !area.isActive });
                      showFlash(`${area.pinCode} ${area.isActive ? 'paused' : 'delivering again'}`);
                    }}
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
                    onConfirm={() => {
                      setAreas((list) => list.filter((item) => item.id !== area.id));
                      showFlash(`${area.pinCode} removed`);
                    }}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <form
          {...previewSubmit((data, form) => {
            const pin = text(data, 'pin');
            const city = text(data, 'city');
            const amount = parseRupees(data.get('charge'));
            if (!PIN.test(pin)) return setAddError('Enter a 6-digit PIN code.');
            if (areas.some((item) => item.pinCode === pin)) return setAddError(`${pin} is already in the list.`);
            if (!city) return setAddError('Enter the city or area.');
            if (amount === null) return setAddError('Enter the delivery charge in rupees, or 0.');
            setAddError(null);
            setAreas((list) =>
              [...list, { id: `sa-${pin}`, pinCode: pin, city, chargePaise: amount, isActive: true }].sort((a, b) =>
                a.pinCode.localeCompare(b.pinCode),
              ),
            );
            form.reset();
            showFlash(`${pin} added`);
          })}
          noValidate
          className="grid gap-3 border-t border-border p-5 sm:grid-cols-4 sm:items-end"
        >
          <TextField label="New PIN code" name="pin" required inputMode="numeric" maxLength={6} error={addError} />
          <TextField label="City or area" name="city" required />
          <TextField label="Charge (₹)" name="charge" required inputMode="decimal" />
          <div>
            <button type="submit" className={buttonClass('secondary')}>
              <Plus aria-hidden className="size-4" />
              Add PIN code
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
