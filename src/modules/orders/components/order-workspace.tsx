'use client';

import type { OrderStatus } from '@nat/contracts/enums';
import { CalendarDays, ClipboardList, IndianRupee, type LucideIcon, User } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { formatDate, formatDateTime, formatInr, formatPhone, nowIso, parseRupees, plural, toRupeeInput } from '@/shared/lib/format';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { SelectField, TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StatusBadge } from '@/shared/ui/status-badge';
import { SummaryList } from '@/shared/ui/summary-list';
import { Table, Td, Th } from '@/shared/ui/table';
import { Timeline } from '@/shared/ui/timeline';
import type { AdminOrder, DeliveryDetails, InternalNote, StatusChange } from '../types/admin-order';
import { CUSTOMER_CAN_CANCEL, DELIVERY_METHOD, NEXT_STATUSES, NEXT_STEP, ORDER_STATUS, ORDER_TYPE } from '../types/labels';
import { OrderProgress } from './order-progress';

interface OrderWorkspaceProps {
  order: AdminOrder;
  /** The payments panel, composed by the page from the payments module. */
  payments?: ReactNode;
  /** Link to the custom request this order came from, composed by the page. */
  requestLink?: ReactNode;
  onTotalChange?: (totalPaise: number) => void;
}

const BY_LABEL: Record<StatusChange['by'], string> = { admin: 'Admin', customer: 'Customer', system: 'System' };

export function OrderWorkspace({ order, payments, requestLink, onTotalChange }: OrderWorkspaceProps) {
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [history, setHistory] = useState(order.history);
  const [notes, setNotes] = useState<InternalNote[]>(order.notes);
  const [deliveryCharge, setDeliveryCharge] = useState(order.pricing.deliveryChargePaise);
  const [chargeLog, setChargeLog] = useState<{ id: string; at: string; title: string; detail: string }[]>([]);
  const [delivery, setDelivery] = useState<DeliveryDetails>(order.delivery);
  const [chargeError, setChargeError] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState(order.cancelReason);
  const [flash, showFlash] = useFlash();

  const total = order.pricing.subtotalPaise - order.pricing.discountPaise + deliveryCharge + order.pricing.taxPaise;
  const nextOptions = NEXT_STATUSES[status];
  const finished = status === 'delivered' || status === 'cancelled';

  const changeStatus = (to: OrderStatus, note: string | null) => {
    setHistory((rows) => [...rows, { id: `h-${Date.now()}`, at: nowIso(), from: status, to, note, by: 'admin' }]);
    setStatus(to);
    showFlash(`Status changed to ${ORDER_STATUS[to].label}. The customer is notified by email.`);
  };

  return (
    <div className="flex flex-col gap-6">
      <OrderProgress status={status} skipMaking={order.allReadyMade} />

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard icon={ClipboardList} label="Status">
          <StatusBadge tone={ORDER_STATUS[status].tone}>{ORDER_STATUS[status].label}</StatusBadge>
          <span className="mt-1 block text-sm text-text-muted">
            {NEXT_STEP[status] ? `Next: ${NEXT_STEP[status]}` : status === 'delivered' ? 'Complete' : 'Closed'}
          </span>
        </SummaryCard>
        <SummaryCard icon={IndianRupee} label="Order total">
          <span className="text-2xl font-semibold tabular-nums">{formatInr(total)}</span>
          <span className="block text-sm text-text-muted">
            {plural(order.items.reduce((sum, line) => sum + line.quantity, 0), 'item')} · delivery{' '}
            {deliveryCharge === 0 ? 'free' : formatInr(deliveryCharge)}
          </span>
        </SummaryCard>
        <SummaryCard icon={User} label="Customer">
          <Link href={routes.customer(order.customer.id)} className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-brand hover:underline">
            {order.customer.name}
          </Link>
          <span className="block text-sm text-text-muted">
            {order.shippingAddress.city} · {formatPhone(order.customer.phoneE164)}
          </span>
        </SummaryCard>
        <SummaryCard icon={CalendarDays} label="Placed">
          <span className="font-semibold">{formatDateTime(order.placedAt)}</span>
          <span className="block text-sm text-text-muted">
            {ORDER_TYPE[order.type]}
            {delivery.expectedOn && ` · due ${formatDate(delivery.expectedOn)}`}
          </span>
          {requestLink}
        </SummaryCard>
      </dl>
      <Flash message={flash} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-6">

          <Panel title="Status" description="Each change is recorded and the customer gets an email.">
            {finished ? (
              <p className="text-sm text-text-muted">
                {status === 'delivered' ? 'This order is complete.' : `Cancelled. Reason: ${cancelReason ?? 'not given'}`}
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                <form
                  key={status}
                  {...previewSubmit((data) => {
                    const to = text(data, 'status') as OrderStatus;
                    if (!to) return;
                    changeStatus(to, text(data, 'note') || null);
                  })}
                  className="grid gap-3 sm:grid-cols-2"
                >
                  <SelectField
                    label="Move to"
                    name="status"
                    options={nextOptions.map((value) => ({ value, label: ORDER_STATUS[value].label }))}
                  />
                  <TextField label="Message to the customer" name="note" hint="Shown in their order history" />
                  <div className="sm:col-span-2">
                    <button type="submit" className={buttonClass('primary')}>
                      Update status
                    </button>
                  </div>
                </form>
                <div className="border-t border-border pt-4">
                  <p className="mb-2 text-sm text-text-muted">
                    {CUSTOMER_CAN_CANCEL.includes(status)
                      ? 'The customer can still cancel this order themselves.'
                      : 'The order is past confirmation, so the customer can no longer cancel. Cancelling here overrides that.'}
                  </p>
                  <ConfirmDialog
                    trigger="Cancel order"
                    triggerVariant="danger"
                    danger
                    requireReason
                    title={`Cancel order ${order.ref}?`}
                    description={
                      <>
                        The customer is told by email. Stock for ready-made items goes back to inventory. Record any refund in
                        Payments afterwards.
                      </>
                    }
                    confirmLabel="Cancel order"
                    onConfirm={(reason) => {
                      setCancelReason(reason);
                      changeStatus('cancelled', reason);
                    }}
                  />
                </div>
              </div>
            )}
          </Panel>

          <Panel title="Items" flush>
            <Table caption={`Items in order ${order.ref}`} minWidth="32rem">
              <thead>
                <tr>
                  <Th>Item</Th>
                  <Th className="text-right">Price</Th>
                  <Th className="text-right">Qty</Th>
                  <Th className="text-right">Total</Th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((line) => (
                  <tr key={line.id}>
                    <Td>
                      <span className="font-semibold">{line.nameSnapshot}</span>
                      {line.variantSnapshot && <p className="text-xs text-text-muted">{line.variantSnapshot}</p>}
                      {line.customisation &&
                        Object.entries(line.customisation).map(([key, value]) => (
                          <p key={key} className="text-xs text-text-muted">
                            {key}: {value}
                          </p>
                        ))}
                    </Td>
                    <Td className="text-right tabular-nums">{formatInr(line.unitPricePaise)}</Td>
                    <Td className="text-right tabular-nums">{line.quantity}</Td>
                    <Td className="text-right tabular-nums">{formatInr(line.lineTotalPaise)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="px-5 py-3">
              <SummaryList
                items={[
                  { label: 'Subtotal', value: formatInr(order.pricing.subtotalPaise) },
                  ...(order.pricing.discountPaise > 0
                    ? [
                        {
                          label: `Discount${order.pricing.appliedPromotions[0]?.code ? ` (${order.pricing.appliedPromotions[0].code})` : ''}`,
                          value: `− ${formatInr(order.pricing.discountPaise)}`,
                        },
                      ]
                    : []),
                  { label: 'Delivery', value: deliveryCharge === 0 ? 'Free' : formatInr(deliveryCharge) },
                  { label: 'Total', value: formatInr(total), strong: true },
                ]}
              />
              {!finished && (
                <details className="mt-2">
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">
                    Change delivery charge
                  </summary>
                  <form
                    {...previewSubmit((data) => {
                      const amount = parseRupees(data.get('charge'));
                      const reason = text(data, 'reason');
                      if (amount === null) return setChargeError('Enter a rupee amount, such as 150 or 0 for free.');
                      if (reason.length < 5) return setChargeError('Write a reason of at least 5 characters.');
                      setChargeError(null);
                      setChargeLog((rows) => [
                        ...rows,
                        {
                          id: `c-${Date.now()}`,
                          at: nowIso(),
                          title: `Delivery charge ${formatInr(deliveryCharge)} → ${formatInr(amount)}`,
                          detail: reason,
                        },
                      ]);
                      setDeliveryCharge(amount);
                      onTotalChange?.(order.pricing.subtotalPaise - order.pricing.discountPaise + amount);
                      showFlash('Delivery charge changed and recorded in the audit log');
                    })}
                    className="grid gap-3 pb-2 sm:grid-cols-2"
                  >
                    <TextField
                      label="New charge (₹)"
                      name="charge"
                      required
                      inputMode="decimal"
                      defaultValue={toRupeeInput(deliveryCharge)}
                      error={chargeError}
                    />
                    <TextField label="Reason" name="reason" required hint="Kept in the audit log" />
                    <div>
                      <button type="submit" className={buttonClass('secondary')}>
                        Save charge
                      </button>
                    </div>
                  </form>
                </details>
              )}
            </div>
          </Panel>

          <Panel title="Delivery" description="Tracked by hand until a delivery partner is connected.">
            <form
              {...previewSubmit((data) => {
                setDelivery({
                  method: text(data, 'method') as DeliveryDetails['method'],
                  trackingNote: text(data, 'tracking') || null,
                  expectedOn: text(data, 'expected') || null,
                  deliveryNote: text(data, 'deliveryNote') || null,
                });
                showFlash('Delivery details saved');
              })}
              className="grid gap-3 sm:grid-cols-2"
            >
              <SelectField
                label="Method"
                name="method"
                defaultValue={delivery.method}
                options={Object.entries(DELIVERY_METHOD).map(([value, label]) => ({ value, label }))}
              />
              <TextField label="Expected on" name="expected" type="date" defaultValue={delivery.expectedOn ?? ''} />
              <TextField
                label="Tracking details"
                name="tracking"
                className="sm:col-span-2"
                defaultValue={delivery.trackingNote ?? ''}
                hint="Courier name and docket number, or who is delivering. The customer sees this."
              />
              <TextAreaField
                label="Delivery note"
                name="deliveryNote"
                className="sm:col-span-2"
                defaultValue={delivery.deliveryNote ?? ''}
                hint="For example where it was left. The customer sees this."
              />
              <div>
                <button type="submit" className={buttonClass('secondary')}>
                  Save delivery details
                </button>
              </div>
            </form>
          </Panel>

          <Panel title="Internal notes" description="Only admins see these. Customers never do.">
            <form
              {...previewSubmit((data, form) => {
                const body = text(data, 'note');
                if (!body) return;
                setNotes((rows) => [...rows, { id: `n-${Date.now()}`, at: nowIso(), body }]);
                form.reset();
                showFlash('Note added');
              })}
              className="flex flex-col gap-3"
            >
              <TextAreaField label="New note" name="note" required />
              <div>
                <button type="submit" className={buttonClass('secondary')}>
                  Add note
                </button>
              </div>
            </form>
            <div className="mt-5">
              <Timeline
                empty="No notes yet."
                entries={notes.map((note) => ({ id: note.id, at: note.at, title: note.body, by: 'Admin' }))}
              />
            </div>
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Contact and address">
            <p className="font-semibold">
              <Link href={routes.customer(order.customer.id)} className="text-brand hover:underline">
                {order.customer.name}
              </Link>
            </p>
            <p className="mt-1 break-words text-sm">{order.customer.email}</p>
            <p className="text-sm">{formatPhone(order.customer.phoneE164)}</p>
            <h3 className="mt-4 font-sans text-sm font-semibold">Deliver to</h3>
            <address className="mt-1 text-sm not-italic text-text-muted">
              {order.shippingAddress.recipientName}
              <br />
              {order.shippingAddress.line1}
              {order.shippingAddress.line2 && (
                <>
                  <br />
                  {order.shippingAddress.line2}
                </>
              )}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pinCode}
              <br />
              {formatPhone(order.shippingAddress.phoneE164)}
            </address>
            <p className="mt-4 text-sm">
              <span className="font-semibold">Customer can cancel: </span>
              {CUSTOMER_CAN_CANCEL.includes(status) ? 'yes' : 'no'}
              <span className="block text-xs text-text-muted">Decided by the server from the status.</span>
            </p>
          </Panel>

          {payments}

          <Panel title="History">
            <Timeline
              entries={[
                ...history.map((row) => ({
                  id: row.id,
                  at: row.at,
                  title: row.from ? `${ORDER_STATUS[row.from].label} → ${ORDER_STATUS[row.to].label}` : `Order ${ORDER_STATUS[row.to].label.toLowerCase()}`,
                  detail: row.note,
                  by: BY_LABEL[row.by],
                })),
                ...chargeLog.map((row) => ({ ...row, by: 'Admin' })),
              ]}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-border bg-surface p-4">
      <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-brand">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <dt className="text-sm text-text-muted">{label}</dt>
        <dd className="mt-0.5">{children}</dd>
      </div>
    </div>
  );
}
