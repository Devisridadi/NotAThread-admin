'use client';

import type { PaymentKind, PaymentMethod, PaymentStatus, RefundStatus } from '@nat/contracts/enums';
import type { PrivateFileUrl } from '@nat/contracts/files';
import { shopPaths } from '@nat/contracts/paths';
import { PAYMENT_KINDS, recordPaymentSchema, recordRefundSchema, REFUND_TRANSITIONS, type PaymentLedger } from '@nat/contracts/payments';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { adminRequest, problemsOf } from '@/shared/lib/admin-client';
import { formatDate, formatInr, parseRupees, todayInput } from '@/shared/lib/format';
import { text } from '@/shared/lib/form-text';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { SelectField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StatusBadge, type BadgeTone } from '@/shared/ui/status-badge';
import { SummaryList } from '@/shared/ui/summary-list';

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

const REFUND: Record<RefundStatus, { label: string; tone: BadgeTone; action: string }> = {
  pending: { label: 'Pending', tone: 'warning', action: 'Reopen' },
  approved: { label: 'Approved', tone: 'info', action: 'Approve' },
  processed: { label: 'Paid back', tone: 'success', action: 'Mark paid back' },
  rejected: { label: 'Rejected', tone: 'neutral', action: 'Reject' },
};

const STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid',
  partially_paid: 'Part paid',
  paid: 'Paid',
  partially_refunded: 'Part refunded',
  refunded: 'Refunded',
};

const handle = (onValid: (data: FormData, form: HTMLFormElement) => void) => ({
  method: 'post' as const,
  noValidate: true,
  onSubmit: (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onValid(new FormData(event.currentTarget), event.currentTarget);
  },
});

interface Pending {
  question: string;
  run: () => Promise<boolean>;
}

interface PaymentPanelProps {
  ledger: PaymentLedger;
  /** Custom orders take advances against a quotation; shop orders are mostly cash on delivery. */
  orderType: 'regular' | 'custom';
}

export function PaymentPanel({ ledger: initial, orderType }: PaymentPanelProps) {
  const router = useRouter();
  const [ledger, setLedger] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [confirming, setConfirming] = useState<{ form: 'payment' | 'refund'; step: Pending } | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, showFlash] = useFlash();
  /** The same key for the same payment, so sending it again never records it twice. */
  const attempt = useRef<{ content: string; key: string } | null>(null);
  useEffect(() => setLedger(initial), [initial]);

  const { payments, refunds, totalPaise, paidPaise, refundedPaise, balancePaise, paymentStatus: status } = ledger;
  const api = shopPaths.admin;

  /** Saves on the server; the figures shown are the ones it answers with. */
  const act = async (call: () => Promise<PaymentLedger>, done: string): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setProblems([]);
    try {
      setLedger(await call());
      showFlash(done);
      router.refresh();
      return true;
    } catch (failure) {
      setProblems(problemsOf(failure));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const recordPayment = (data: FormData, form: HTMLFormElement) => {
    const amountPaise = parseRupees(data.get('amount'));
    if (amountPaise === null || amountPaise === 0) return setError('Enter the amount received in rupees.');
    if (amountPaise > balancePaise) return setError(`Only ${formatInr(balancePaise)} is left to pay.`);
    const date = text(data, 'date');
    const body = {
      orderId: ledger.orderId,
      kind: text(data, 'kind') as PaymentKind,
      method: text(data, 'method') as PaymentMethod,
      amountPaise,
      reference: text(data, 'reference') || null,
      // Today means now; an earlier day is noted at midday.
      receivedAt: (date === todayInput() ? new Date() : new Date(`${date}T12:00:00+05:30`)).toISOString(),
    };
    const checked = recordPaymentSchema.safeParse(body);
    if (!checked.success) return setError(checked.error.issues[0]?.message ?? 'Check the details.');
    setError(null);
    const content = JSON.stringify([body.kind, body.method, body.amountPaise, body.reference, date]);
    if (attempt.current?.content !== content) attempt.current = { content, key: crypto.randomUUID() };
    const { key } = attempt.current;
    setConfirming({
      form: 'payment',
      step: {
        question: `Record ${formatInr(amountPaise)} received by ${METHOD[body.method].toLowerCase()} on ${formatDate(body.receivedAt)}?`,
        run: async () => {
          const saved = await act(() => adminRequest<PaymentLedger>(api.payments, { method: 'POST', body, headers: { 'Idempotency-Key': key } }), 'Payment recorded.');
          if (saved) {
            attempt.current = null;
            form.reset();
          }
          return saved;
        },
      },
    });
  };

  const recordRefund = (data: FormData, form: HTMLFormElement) => {
    const amountPaise = parseRupees(data.get('amount'));
    if (amountPaise === null || amountPaise === 0) return setRefundError('Enter the refund amount in rupees.');
    if (amountPaise > ledger.refundablePaise) return setRefundError(`A refund can be at most ${formatInr(ledger.refundablePaise)}.`);
    const body = { orderId: ledger.orderId, amountPaise, status: text(data, 'status'), reason: text(data, 'reason'), reference: text(data, 'reference') || null };
    const checked = recordRefundSchema.safeParse(body);
    if (!checked.success) return setRefundError(checked.error.issues[0]?.message ?? 'Check the details.');
    setRefundError(null);
    setConfirming({
      form: 'refund',
      step: {
        question: `Record a refund of ${formatInr(amountPaise)} as ${REFUND[checked.data.status].label.toLowerCase()}? The customer is told.`,
        run: async () => {
          const saved = await act(() => adminRequest<PaymentLedger>(api.refunds, { method: 'POST', body }), 'Refund recorded.');
          if (saved) form.reset();
          return saved;
        },
      },
    });
  };

  const downloadReceipt = async () => {
    setProblems([]);
    try {
      const { url } = await adminRequest<PrivateFileUrl>(api.orderReceipt(ledger.orderId));
      const link = document.createElement('a');
      link.href = url;
      link.download = `receipt-${ledger.orderRef}.pdf`;
      document.body.append(link);
      link.click();
      link.remove();
    } catch (failure) {
      setProblems(problemsOf(failure));
    }
  };

  const confirmBox = (form: 'payment' | 'refund') =>
    confirming?.form === form && (
      <div role="group" aria-label="Confirm" className="mb-3 rounded-xl border border-warning/40 bg-warning/5 p-4 text-sm sm:col-span-2">
        <p className="font-semibold">{confirming.step.question}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            className={buttonClass('primary')}
            onClick={() => void confirming.step.run().then(() => setConfirming(null))}
          >
            Yes, save it
          </button>
          <button type="button" className={buttonClass('secondary')} onClick={() => setConfirming(null)}>
            Back
          </button>
        </div>
      </div>
    );

  return (
    <Panel
      title="Payments"
      description="Paid and balance are worked out from the records below."
      actions={<StatusBadge tone={status === 'paid' ? 'success' : status === 'unpaid' ? 'warning' : 'info'}>{STATUS_LABEL[status]}</StatusBadge>}
    >
      <Flash message={flash} />
      {problems.length > 0 && (
        <div role="alert" className="mb-3 rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
          {problems.map((problem) => (
            <p key={problem}>{problem}</p>
          ))}
        </div>
      )}
      <SummaryList
        items={[
          { label: 'Order total', value: formatInr(totalPaise) },
          { label: 'Received', value: formatInr(paidPaise) },
          { label: 'Refunded', value: formatInr(refundedPaise) },
          { label: 'Balance due', value: formatInr(balancePaise), strong: true },
        ]}
      />

      <button type="button" onClick={() => void downloadReceipt()} className={buttonClass('secondary', 'mt-3')}>
        Download receipt
      </button>

      <h3 className="mt-5 font-sans text-sm font-semibold">Payments received</h3>
      {payments.length === 0 ? (
        <p className="mt-1 text-sm text-text-muted">Nothing recorded yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
          {payments.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
              <div className="min-w-0">
                <p className={item.status === 'voided' ? 'text-text-muted line-through' : ''}>
                  <span className="font-semibold tabular-nums">{formatInr(item.amountPaise)}</span> · {KIND[item.kind]} · {METHOD[item.method]}
                </p>
                <p className="text-xs text-text-muted">
                  {formatDate(item.receivedAt)}
                  {item.reference && ` · ${item.reference}`}
                  {item.voidReason && ` · Voided: ${item.voidReason}`}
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
                  onConfirm={(reason) => void act(() => adminRequest<PaymentLedger>(api.paymentVoid(item.id), { method: 'POST', body: { reason } }), 'Payment voided.')}
                />
              ) : (
                <StatusBadge tone="neutral">Voided</StatusBadge>
              )}
            </li>
          ))}
        </ul>
      )}

      {ledger.canRecordPayment && (
        <details className="mt-4">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">Record a payment</summary>
          <form {...handle(recordPayment)} onChange={() => setConfirming(null)} className="grid gap-3 pb-2 sm:grid-cols-2">
            <SelectField
              label="Type"
              name="kind"
              defaultValue={paidPaise > 0 ? 'balance' : orderType === 'custom' ? 'advance' : 'offline'}
              options={PAYMENT_KINDS.map((value) => ({ value, label: KIND[value] }))}
            />
            <SelectField label="Method" name="method" options={Object.entries(METHOD).map(([value, label]) => ({ value, label }))} />
            <TextField label="Amount (₹)" name="amount" required inputMode="decimal" error={error} hint={`Balance due ${formatInr(balancePaise)}`} />
            <TextField label="Received on" name="date" type="date" required defaultValue={todayInput()} max={todayInput()} />
            <TextField label="Reference" name="reference" className="sm:col-span-2" hint="UPI or bank reference, receipt number" />
            {confirmBox('payment')}
            <div>
              <button type="submit" disabled={busy} className={buttonClass('primary')}>
                Save payment
              </button>
            </div>
          </form>
        </details>
      )}

      <h3 className="mt-5 font-sans text-sm font-semibold">Refunds</h3>
      {refunds.length === 0 ? (
        <p className="mt-1 text-sm text-text-muted">No refunds.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
          {refunds.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
              <div className="min-w-0">
                <span className="font-semibold tabular-nums">{formatInr(item.amountPaise)}</span>{' '}
                <StatusBadge tone={REFUND[item.status].tone}>{REFUND[item.status].label}</StatusBadge>
                <p className="text-xs text-text-muted">
                  {formatDate(item.createdAt)} · {item.reason}
                </p>
              </div>
              {REFUND_TRANSITIONS[item.status].length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {REFUND_TRANSITIONS[item.status].map((next) => (
                    <ConfirmDialog
                      key={next}
                      trigger={REFUND[next].action}
                      triggerVariant={next === 'rejected' ? 'quiet' : 'secondary'}
                      danger={next === 'rejected'}
                      requireReason
                      title={`${REFUND[next].action}: refund of ${formatInr(item.amountPaise)}?`}
                      description="The customer is told. The reason is kept in the audit log."
                      confirmLabel={REFUND[next].action}
                      onConfirm={(reason) =>
                        void act(() => adminRequest<PaymentLedger>(api.refund(item.id), { method: 'PATCH', body: { status: next, reason } }), 'Refund status updated.')
                      }
                    />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {ledger.refundablePaise > 0 && (
        <details className="mt-4">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">Record a refund</summary>
          <form {...handle(recordRefund)} onChange={() => setConfirming(null)} className="grid gap-3 pb-2 sm:grid-cols-2">
            <TextField label="Amount (₹)" name="amount" required inputMode="decimal" error={refundError} hint={`At most ${formatInr(ledger.refundablePaise)}`} />
            <SelectField
              label="Status"
              name="status"
              defaultValue="pending"
              options={(['pending', 'approved', 'processed'] as const).map((value) => ({ value, label: REFUND[value].label }))}
            />
            <TextField label="Reason" name="reason" required hint="Kept in the audit log" />
            <TextField label="Reference" name="reference" />
            {confirmBox('refund')}
            <div>
              <button type="submit" disabled={busy} className={buttonClass('secondary')}>
                Save refund
              </button>
            </div>
          </form>
        </details>
      )}
    </Panel>
  );
}
