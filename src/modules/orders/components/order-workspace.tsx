'use client';

import { localityLine } from '@nat/contracts/countries';
import type { OrderStatus } from '@nat/contracts/enums';
import { confirmationBlock } from '@nat/contracts/orders';
import { CalendarDays, ClipboardList, IndianRupee, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { adminRequest, problemsOf } from '@/shared/lib/admin-client';
import { shopPaths } from '@nat/contracts/paths';
import { formatDate, formatDateTime, formatInr, formatPhone, parseRupees, plural, toRupeeInput } from '@/shared/lib/format';
import { text } from '@/shared/lib/form-text';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { ProductPicture } from '@/shared/ui/product-picture';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { SelectField, TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { Records } from '@/shared/ui/records';
import { StatusBadge } from '@/shared/ui/status-badge';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';
import { SummaryList } from '@/shared/ui/summary-list';
import { Timeline } from '@/shared/ui/timeline';
import type { AdminOrder, StatusChange } from '../types/admin-order';
import { CUSTOMER_CAN_CANCEL, DELIVERY_METHOD, NEXT_STATUSES, NEXT_STEP, ORDER_SOURCE, ORDER_STATUS, ORDER_TYPE } from '../types/labels';
import { OrderProgress } from './order-progress';

interface OrderWorkspaceProps {
  order: AdminOrder;
  /** The payments panel, composed by the page from the payments module. */
  payments?: ReactNode;
  /** Link to the custom request this order came from, composed by the page. */
  requestLink?: ReactNode;
  onTotalChange?: (totalPaise: number) => void;
}

/** What the delivery form sends back, so saving a charge does not clear the details. */
const deliveryBody = (delivery: AdminOrder['delivery']) => ({
  method: delivery.method,
  expectedOn: delivery.expectedOn,
  carrierName: delivery.carrierName,
  trackingRef: delivery.trackingRef,
  trackingUrl: delivery.trackingUrl,
  deliveryNote: delivery.deliveryNote,
});

const BY_LABEL: Record<StatusChange['by'], string> = { admin: 'Admin', customer: 'Customer', system: 'System' };

/** A form that is handled in the page. `post` keeps typed values out of the address bar if it is sent too early. */
const handle = (onValid: (data: FormData, form: HTMLFormElement) => void) => ({
  method: 'post' as const,
  onSubmit: (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onValid(new FormData(event.currentTarget), event.currentTarget);
  },
});

export function OrderWorkspace({ order: initial, payments, requestLink, onTotalChange }: OrderWorkspaceProps) {
  const router = useRouter();
  const [order, setOrder] = useState<AdminOrder>(initial);
  // A payment recorded beside this changes the order: the server's newer copy replaces the one shown.
  useEffect(() => setOrder(initial), [initial]);
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [chargeError, setChargeError] = useState<string | null>(null);
  const [flash, showFlash] = useFlash();

  const { status, history, notes, delivery } = order;
  const deliveryCharge = order.pricing.deliveryChargePaise;
  const cancelReason = order.cancelReason;
  const total = order.pricing.totalPaise;
  const nextOptions = NEXT_STATUSES[status];
  const finished = status === 'delivered' || status === 'cancelled';
  const pending = order.deliveryPending;
  const deliveryText = pending ? 'Not added yet' : deliveryCharge === 0 ? 'Free' : formatInr(deliveryCharge);
  /** Why the order cannot be confirmed yet. The server checks the same rule. */
  const unconfirmable =
    status === 'placed' ? confirmationBlock({ type: order.type, deliveryPending: pending, totalPaise: total, paidPaise: order.paidPaise, refundedPaise: order.refundedPaise }) : null;
  const api = shopPaths.admin;

  /** Saves on the server; the screen shows what the server answers, so it never claims a change that did not happen. */
  const act = async (call: () => Promise<AdminOrder>, done: string): Promise<boolean> => {
    setBusy(true);
    setProblems([]);
    try {
      const next = await call();
      setOrder(next);
      onTotalChange?.(next.pricing.totalPaise);
      showFlash(done);
      router.refresh();
      return true;
    } catch (error) {
      setProblems(problemsOf(error));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = (to: OrderStatus, note: string | null) =>
    act(
      () => adminRequest<AdminOrder>(api.orderStatus(order.id), { method: 'POST', body: { toStatus: to, reason: note } }),
      `Status changed to ${ORDER_STATUS[to].label}.`,
    );

  return (
    <div className="flex flex-col gap-6">
      <OrderProgress status={status} skipMaking={order.allReadyMade} />

      <SummaryCards>
        <SummaryCard
          icon={ClipboardList}
          label="Status"
          value={<StatusBadge tone={ORDER_STATUS[status].tone}>{ORDER_STATUS[status].label}</StatusBadge>}
          note={NEXT_STEP[status] ? `Next: ${NEXT_STEP[status]}` : status === 'delivered' ? 'Complete' : 'Closed'}
        />
        <SummaryCard
          icon={IndianRupee}
          label="Order total"
          value={formatInr(total)}
          note={`${plural(order.items.reduce((sum, line) => sum + line.quantity, 0), 'item')} · delivery ${deliveryText.toLowerCase()}`}
        />
        <SummaryCard
          icon={User}
          label="Customer"
          value={
            <Link
              href={routes.customer(order.customer.id)}
              className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-brand hover:underline"
            >
              {order.customer.name}
            </Link>
          }
          note={`${order.shippingAddress.city} · ${formatPhone(order.customer.phoneE164)}`}
        />
        <SummaryCard
          icon={CalendarDays}
          label="Placed"
          value={<span className="font-semibold">{formatDateTime(order.placedAt)}</span>}
          note={
            <>
              {ORDER_TYPE[order.type]}
              {order.source !== 'website' && ` · from ${ORDER_SOURCE[order.source]}`}
              {delivery.expectedOn && ` · due ${formatDate(delivery.expectedOn)}`}
              {requestLink}
            </>
          }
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

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-6">

          <Panel title="Status" description="Each change is recorded in the history.">
            {finished ? (
              <p className="text-sm text-text-muted">
                {status === 'delivered' ? 'This order is complete.' : `Cancelled. Reason: ${cancelReason ?? 'not given'}`}
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {unconfirmable && (
                  <p className="rounded-xl border border-warning/40 bg-warning/5 p-3 text-sm">{unconfirmable}</p>
                )}
                <form
                  key={status}
                  {...handle((data) => {
                    const to = text(data, 'status') as OrderStatus;
                    if (!to) return;
                    void changeStatus(to, text(data, 'note') || null);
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
                    <button type="submit" disabled={busy} className={buttonClass('primary')}>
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
                        {order.customer.email ? 'The customer is told by email.' : 'This customer has no email, so tell them yourself.'} Stock for ready-made items goes back to inventory.
                      </>
                    }
                    confirmLabel="Cancel order"
                    onConfirm={(reason) =>
                      void act(
                        () => adminRequest<AdminOrder>(api.orderCancel(order.id), { method: 'POST', body: { reason } }),
                        'Order cancelled. Its stock went back.',
                      )
                    }
                  />
                </div>
              </div>
            )}
          </Panel>

          <Panel title="Items" flush>
            <Records
              caption={`Items in order ${order.ref}`}
              rows={order.items}
              rowKey={(line) => line.id}
              minWidth="30rem"
              columns={[
                {
                  header: 'Item',
                  cell: (line) => (
                    <div className="flex items-center gap-3">
                      <ProductPicture id={line.productId} name={line.nameSnapshot} size="lg" />
                      <div className="min-w-0">
                        <span className="font-semibold">{line.nameSnapshot}</span>
                        {line.variantSnapshot && <p className="text-xs text-text-muted">{line.variantSnapshot}</p>}
                        {line.customisation &&
                          Object.entries(line.customisation).map(([key, value]) => (
                            <p key={key} className="text-xs text-text-muted">
                              {key}: {value}
                            </p>
                          ))}
                      </div>
                    </div>
                  ),
                },
                { header: 'Price', align: 'right', cell: (line) => formatInr(line.unitPricePaise) },
                { header: 'Qty', align: 'right', cell: (line) => line.quantity },
                { header: 'Total', align: 'right', cell: (line) => formatInr(line.lineTotalPaise) },
              ]}
            />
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
                  { label: 'Delivery', value: deliveryText },
                  { label: pending ? 'Total before delivery' : 'Total', value: formatInr(total), strong: true },
                ]}
              />
              {!finished && (
                <details key={pending ? 'add' : 'change'} className="mt-2" open={pending || undefined}>
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">
                    {pending ? 'Add delivery charge' : 'Change delivery charge'}
                  </summary>
                  <form
                    {...handle((data) => {
                      const amount = parseRupees(data.get('charge'));
                      const reason = text(data, 'reason');
                      if (amount === null) return setChargeError('Enter a rupee amount, such as 150 or 0 for free.');
                      if (reason.length < 5) return setChargeError('Write a reason of at least 5 characters.');
                      setChargeError(null);
                      void act(
                        () =>
                          adminRequest<AdminOrder>(api.orderDelivery(order.id), {
                            method: 'PATCH',
                            body: { ...deliveryBody(delivery), deliveryChargePaise: amount, reason },
                          }),
                        pending ? 'Delivery charge added. The customer is told the new total.' : 'Delivery charge changed. The customer is told the new total.',
                      );
                    })}
                    className="grid gap-3 pb-2 sm:grid-cols-2"
                  >
                    <TextField
                      label={pending ? 'Delivery charge (₹)' : 'New charge (₹)'}
                      name="charge"
                      required
                      inputMode="decimal"
                      defaultValue={pending ? '' : toRupeeInput(deliveryCharge)}
                      error={chargeError}
                    />
                    <TextField label="Reason" name="reason" required defaultValue={pending ? 'Delivery charge quoted' : ''} hint="Kept in the audit log" />
                    <div>
                      <button type="submit" disabled={busy} className={buttonClass('secondary')}>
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
              {...handle((data) => {
                void act(
                  () =>
                    adminRequest<AdminOrder>(api.orderDelivery(order.id), {
                      method: 'PATCH',
                      body: {
                        method: text(data, 'method'),
                        expectedOn: text(data, 'expected') || null,
                        carrierName: text(data, 'carrier') || null,
                        trackingRef: text(data, 'tracking') || null,
                        trackingUrl: text(data, 'trackingUrl') || null,
                        deliveryNote: text(data, 'deliveryNote') || null,
                      },
                    }),
                  'Delivery details saved',
                );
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
              <TextField label="Courier or person delivering" name="carrier" defaultValue={delivery.carrierName ?? ''} hint="The customer sees this." />
              <TextField label="Tracking number" name="tracking" defaultValue={delivery.trackingRef ?? ''} hint="The customer sees this." />
              <TextField
                label="Tracking link"
                name="trackingUrl"
                type="url"
                className="sm:col-span-2"
                defaultValue={delivery.trackingUrl ?? ''}
                hint="Starts with https://. The customer sees this."
              />
              <TextAreaField
                label="Delivery note"
                name="deliveryNote"
                className="sm:col-span-2"
                defaultValue={delivery.deliveryNote ?? ''}
                hint="For example where it was left. The customer sees this."
              />
              <div>
                <button type="submit" disabled={busy} className={buttonClass('secondary')}>
                  Save delivery details
                </button>
              </div>
            </form>
          </Panel>

          <Panel title="Internal notes" description="Only admins see these. Customers never do.">
            <form
              {...handle((data, form) => {
                const body = text(data, 'note');
                if (!body) return;
                void act(() => adminRequest<AdminOrder>(api.orderNotes(order.id), { method: 'POST', body: { body } }), 'Note added').then((ok) => {
                  if (ok) form.reset();
                });
              })}
              className="flex flex-col gap-3"
            >
              <TextAreaField label="New note" name="note" required />
              <div>
                <button type="submit" disabled={busy} className={buttonClass('secondary')}>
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
              <Link href={routes.customer(order.customer.id)} className="inline-flex min-h-11 items-center text-brand hover:underline">
                {order.customer.name}
              </Link>
            </p>
            <p className="mt-1 break-words text-sm">{order.customer.email ?? 'No email'}</p>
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
              {localityLine(order.shippingAddress)}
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
              ]}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
