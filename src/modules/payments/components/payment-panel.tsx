'use client';

import type { Payment } from '@nat/contracts/entities';
import type { PaymentKind, PaymentMethod, PaymentStatus, RefundStatus } from '@nat/contracts/enums';
import { useState } from 'react';
import { formatDate, formatInr, nowIso, parseRupees, todayInput } from '@/shared/lib/format';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { SelectField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StatusBadge, type BadgeTone } from '@/shared/ui/status-badge';
import { SummaryList } from '@/shared/ui/summary-list';
import { Timeline } from '@/shared/ui/timeline';
import type { RefundRecord } from '../services/payments.service';

const KIND: Record<PaymentKind, string> = {
  cod_collection: 'Cash on delivery',
  advance: 'Advance',
  balance: 'Balance',
  offline: 'Other payment',
};

const METHOD: Record<PaymentMethod, string> = {
  cash: 'Cash',
  upi_offline: 'UPI',
  bank_transfer: 'Bank transfer',
  other: 'Other',
};

const REFUND: Record<RefundStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Pending', tone: 'warning' },
  approved: { label: 'Approved', tone: 'info' },
  processed: { label: 'Paid back', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'neutral' },
};

const STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid',
  partially_paid: 'Part paid',
  paid: 'Paid',
  partially_refunded: 'Part refunded',
  refunded: 'Refunded',
};

function paymentStatus(total: number, paid: number, refunded: number): PaymentStatus {
  if (refunded > 0) return refunded >= paid ? 'refunded' : 'partially_refunded';
  if (paid <= 0) return 'unpaid';
  return paid >= total ? 'paid' : 'partially_paid';
}

interface PaymentPanelProps {
  orderRef: string;
  totalPaise: number;
  initialPayments: Payment[];
  initialRefunds: RefundRecord[];
  /** Custom orders take advances against a quotation; shop orders are mostly cash on delivery. */
  orderType: 'regular' | 'custom';
}

interface LogRow {
  id: string;
  at: string;
  title: string;
  detail?: string;
}

export function PaymentPanel({ orderRef, totalPaise, initialPayments, initialRefunds, orderType }: PaymentPanelProps) {
  const [payments, setPayments] = useState(initialPayments);
  const [refunds, setRefunds] = useState(initialRefunds);
  const [log, setLog] = useState<LogRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [flash, showFlash] = useFlash();

  const paid = payments.filter((item) => item.status === 'recorded').reduce((sum, item) => sum + item.amountPaise, 0);
  const refunded = refunds.filter((item) => item.status === 'processed').reduce((sum, item) => sum + item.amountPaise, 0);
  const balance = Math.max(totalPaise - paid, 0);
  const status = paymentStatus(totalPaise, paid, refunded);
  const addLog = (title: string, detail?: string) =>
    setLog((rows) => [...rows, { id: `l-${Date.now()}-${rows.length}`, at: nowIso(), title, detail }]);

  return (
    <Panel
      title="Payments"
      description="Paid and balance are worked out from the records below."
      actions={<StatusBadge tone={status === 'paid' ? 'success' : status === 'unpaid' ? 'warning' : 'info'}>{STATUS_LABEL[status]}</StatusBadge>}
    >
      <Flash message={flash} />
      <SummaryList
        items={[
          { label: 'Order total', value: formatInr(totalPaise) },
          { label: 'Received', value: formatInr(paid) },
          { label: 'Refunded', value: formatInr(refunded) },
          { label: 'Balance due', value: formatInr(balance), strong: true },
        ]}
      />

      <h3 className="mt-5 font-sans text-sm font-semibold">Payments received</h3>
      {payments.length === 0 ? (
        <p className="mt-1 text-sm text-text-muted">Nothing recorded yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
          {payments.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
              <div className={item.status === 'voided' ? 'text-text-muted line-through' : ''}>
                <span className="font-semibold tabular-nums">{formatInr(item.amountPaise)}</span> · {KIND[item.kind]} ·{' '}
                {METHOD[item.method]}
                <p className="text-xs text-text-muted">
                  {formatDate(item.receivedAt)}
                  {item.reference && ` · ${item.reference}`}
                </p>
              </div>
              {item.status === 'recorded' ? (
                <ConfirmDialog
                  trigger="Void"
                  triggerVariant="quiet"
                  danger
                  requireReason
                  title={`Void the ${formatInr(item.amountPaise)} payment?`}
                  description="Use this for a payment entered by mistake. It stays in the history, marked as voided."
                  confirmLabel="Void payment"
                  onConfirm={(reason) => {
                    setPayments((rows) => rows.map((row) => (row.id === item.id ? { ...row, status: 'voided' } : row)));
                    addLog(`Voided ${formatInr(item.amountPaise)} ${KIND[item.kind].toLowerCase()}`, reason);
                    showFlash('Payment voided');
                  }}
                />
              ) : (
                <StatusBadge tone="neutral">Voided</StatusBadge>
              )}
            </li>
          ))}
        </ul>
      )}

      <details className="mt-4">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">Record a payment</summary>
        <form
          {...previewSubmit((data, form) => {
            const amount = parseRupees(data.get('amount'));
            if (amount === null || amount === 0) return setError('Enter the amount received in rupees.');
            setError(null);
            const kind = text(data, 'kind') as PaymentKind;
            const record: Payment = {
              id: `pay-new-${Date.now()}`,
              orderId: `order-${orderRef}`,
              kind,
              method: text(data, 'method') as PaymentMethod,
              amountPaise: amount,
              reference: text(data, 'reference') || null,
              receivedAt: new Date(`${text(data, 'date')}T12:00:00+05:30`).toISOString(),
              status: 'recorded',
            };
            setPayments((rows) => [...rows, record]);
            addLog(`Recorded ${formatInr(amount)} ${KIND[kind].toLowerCase()}`, record.reference ?? undefined);
            form.reset();
            showFlash('Payment recorded');
          })}
          className="grid gap-3 pb-2 sm:grid-cols-2"
        >
          <SelectField
            label="Type"
            name="kind"
            defaultValue={orderType === 'custom' ? 'advance' : 'cod_collection'}
            options={Object.entries(KIND).map(([value, label]) => ({ value, label }))}
          />
          <SelectField label="Method" name="method" options={Object.entries(METHOD).map(([value, label]) => ({ value, label }))} />
          <TextField label="Amount (₹)" name="amount" required inputMode="decimal" error={error} hint={`Balance due ${formatInr(balance)}`} />
          <TextField label="Received on" name="date" type="date" required defaultValue={todayInput()} max={todayInput()} />
          <TextField label="Reference" name="reference" className="sm:col-span-2" hint="UPI or bank reference, receipt number" />
          <div>
            <button type="submit" className={buttonClass('primary')}>
              Save payment
            </button>
          </div>
        </form>
      </details>

      <h3 className="mt-5 font-sans text-sm font-semibold">Refunds</h3>
      {refunds.length === 0 ? (
        <p className="mt-1 text-sm text-text-muted">No refunds.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
          {refunds.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
              <div>
                <span className="font-semibold tabular-nums">{formatInr(item.amountPaise)}</span>{' '}
                <StatusBadge tone={REFUND[item.status].tone}>{REFUND[item.status].label}</StatusBadge>
                <p className="text-xs text-text-muted">
                  {formatDate(item.createdAt)} · {item.reason}
                </p>
              </div>
              {(item.status === 'pending' || item.status === 'approved') && (
                <SelectField
                  label={`Refund status for ${formatInr(item.amountPaise)}`}
                  hideLabel
                  value={item.status}
                  onChange={(event) => {
                    const next = event.target.value as RefundStatus;
                    setRefunds((rows) => rows.map((row) => (row.id === item.id ? { ...row, status: next } : row)));
                    addLog(`Refund of ${formatInr(item.amountPaise)} marked ${REFUND[next].label.toLowerCase()}`);
                    showFlash('Refund status updated');
                  }}
                  options={Object.entries(REFUND).map(([value, entry]) => ({ value, label: entry.label }))}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      <details className="mt-4">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">Record a refund</summary>
        <form
          {...previewSubmit((data, form) => {
            const amount = parseRupees(data.get('amount'));
            const reason = text(data, 'reason');
            if (amount === null || amount === 0) return setRefundError('Enter the refund amount in rupees.');
            if (amount > paid - refunded) return setRefundError(`A refund cannot be more than ${formatInr(paid - refunded)} received.`);
            if (reason.length < 5) return setRefundError('Write a reason of at least 5 characters.');
            setRefundError(null);
            const status = text(data, 'status') as RefundStatus;
            setRefunds((rows) => [
              ...rows,
              { id: `ref-new-${Date.now()}`, orderId: `order-${orderRef}`, amountPaise: amount, status, reason, createdAt: nowIso() },
            ]);
            addLog(`Refund of ${formatInr(amount)} recorded as ${REFUND[status].label.toLowerCase()}`, reason);
            form.reset();
            showFlash('Refund recorded');
          })}
          className="grid gap-3 pb-2 sm:grid-cols-2"
        >
          <TextField label="Amount (₹)" name="amount" required inputMode="decimal" error={refundError} />
          <SelectField
            label="Status"
            name="status"
            defaultValue="pending"
            options={Object.entries(REFUND).filter(([value]) => value !== 'rejected').map(([value, entry]) => ({ value, label: entry.label }))}
          />
          <TextField label="Reason" name="reason" required className="sm:col-span-2" hint="Kept in the audit log" />
          <div>
            <button type="submit" className={buttonClass('secondary')}>
              Save refund
            </button>
          </div>
        </form>
      </details>

      {log.length > 0 && (
        <>
          <h3 className="mt-5 font-sans text-sm font-semibold">Changes made now</h3>
          <div className="mt-2">
            <Timeline entries={log.map((row) => ({ ...row, by: 'Admin' }))} />
          </div>
        </>
      )}
    </Panel>
  );
}
