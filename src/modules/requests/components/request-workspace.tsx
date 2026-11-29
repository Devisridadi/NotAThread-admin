'use client';

import type { QuotationVersion } from '@nat/contracts/entities';
import type { CustomOrderStatus } from '@nat/contracts/enums';
import { CalendarDays, ClipboardList, IndianRupee, User } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { formatDate, formatDateTime, formatInr, formatPhone, nowIso, parseRupees, plural, toRupeeInput, todayInput } from '@/shared/lib/format';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { ProgressSteps, StoppedNotice } from '@/shared/ui/progress-steps';
import { StatusBadge } from '@/shared/ui/status-badge';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';
import { SummaryList } from '@/shared/ui/summary-list';
import { Timeline } from '@/shared/ui/timeline';
import {
  KIND_LABEL,
  neededByText,
  nextStep,
  QUOTE_STATUS,
  REQUEST_STATUS,
  type AdminRequest,
  type RequestMessage,
} from '../types/admin-request';

const CAN_QUOTE: CustomOrderStatus[] = ['submitted', 'under_review', 'quoted', 'rejected', 'expired'];

interface Draft {
  amount: string;
  discount: string;
  description: string;
  note: string;
  validUntil: string;
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

const STEPS = ['Submitted', 'Reviewing', 'Quotation sent', 'Accepted', 'Order created'];
const STEP_AT: Partial<Record<CustomOrderStatus, number>> = { submitted: 0, under_review: 1, quoted: 2, accepted: 3 };
const STOPPED: Partial<Record<CustomOrderStatus, string>> = {
  rejected: 'This request was rejected.',
  expired: 'The quotation expired before the customer accepted it.',
  withdrawn: 'The customer withdrew this request.',
};

export function RequestWorkspace({ request, today }: { request: AdminRequest; today: string }) {
  const [status, setStatus] = useState<CustomOrderStatus>(request.status);
  const [quotes, setQuotes] = useState<QuotationVersion[]>(request.quotations);
  const [messages, setMessages] = useState<RequestMessage[]>(request.messages);
  const [notes, setNotes] = useState(request.notes);
  const [events, setEvents] = useState(request.events);
  const [orderRef, setOrderRef] = useState(request.orderRef);
  const [confirmingSend, setConfirmingSend] = useState(false);
  const [quoteErrors, setQuoteErrors] = useState<string[]>([]);
  const [flash, showFlash] = useFlash();

  const sorted = [...quotes].sort((a, b) => b.version - a.version);
  const latest = sorted[0] ?? null;
  const editingDraft = latest?.status === 'draft' ? latest : null;
  const [draft, setDraft] = useState<Draft>(() => ({
    amount: editingDraft ? toRupeeInput(editingDraft.amountPaise) : latest ? toRupeeInput(latest.amountPaise) : '',
    discount: editingDraft ? toRupeeInput(editingDraft.discountPaise) : '0',
    description: editingDraft?.description ?? latest?.description ?? '',
    note: editingDraft?.customerNote ?? '',
    validUntil: addDays(todayInput(), 10),
  }));

  const addEvent = (title: string, detail: string | null = null) =>
    setEvents((rows) => [...rows, { id: `e-${Date.now()}-${rows.length}`, at: nowIso(), title, detail }]);

  const readDraft = (): { amountPaise: number; discountPaise: number } | null => {
    const problems: string[] = [];
    const amountPaise = parseRupees(draft.amount);
    const discountPaise = draft.discount ? parseRupees(draft.discount) : 0;
    if (amountPaise === null || amountPaise === 0) problems.push('Enter the quotation amount in rupees.');
    if (discountPaise === null) problems.push('The discount must be a rupee amount, or 0.');
    if (amountPaise !== null && discountPaise !== null && discountPaise >= amountPaise)
      problems.push('The discount must be less than the amount.');
    if (draft.description.trim().length < 10) problems.push('Describe what the price includes (at least 10 characters).');
    if (!draft.validUntil || draft.validUntil <= todayInput()) problems.push('Choose a "valid until" date after today.');
    setQuoteErrors(problems);
    return problems.length === 0 && amountPaise !== null && discountPaise !== null ? { amountPaise, discountPaise } : null;
  };

  const writeVersion = (send: boolean) => {
    const amounts = readDraft();
    if (!amounts) return;
    const at = nowIso();
    const version: QuotationVersion = {
      id: editingDraft?.id ?? `${request.id}-q${(latest?.version ?? 0) + 1}`,
      customOrderId: request.id,
      version: editingDraft?.version ?? (latest?.version ?? 0) + 1,
      status: send ? 'sent' : 'draft',
      amountPaise: amounts.amountPaise,
      discountPaise: amounts.discountPaise,
      description: draft.description.trim(),
      customerNote: draft.note.trim() || null,
      validUntil: new Date(`${draft.validUntil}T23:59:00+05:30`).toISOString(),
      sentAt: send ? at : null,
      respondedAt: null,
    };
    setQuotes((rows) => [
      ...rows
        .filter((row) => row.id !== version.id)
        .map((row) => (send && row.status === 'sent' ? { ...row, status: 'superseded' as const } : row)),
      version,
    ]);
    if (send) {
      setStatus('quoted');
      addEvent(`Quotation version ${version.version} sent`, `${formatInr(amounts.amountPaise - amounts.discountPaise)} to pay`);
      showFlash(`Version ${version.version} sent. The customer gets an email and can accept or reject it.`);
    } else {
      showFlash(`Draft version ${version.version} saved. The customer cannot see drafts.`);
    }
    setConfirmingSend(false);
  };

  const customerPays = (() => {
    const amount = parseRupees(draft.amount);
    const discount = draft.discount ? parseRupees(draft.discount) : 0;
    return amount !== null && discount !== null ? Math.max(amount - discount, 0) : null;
  })();

  const stopped = STOPPED[status];
  const due = neededByText({ neededByDate: request.neededByDate, status }, today);
  const offered = latest ? latest.amountPaise - latest.discountPaise : null;

  return (
    <div className="flex flex-col gap-6">
      {stopped ? (
        <StoppedNotice>{stopped}</StoppedNotice>
      ) : (
        // An accepted request that has its order has finished every step.
        <ProgressSteps
          label="Request progress"
          steps={STEPS}
          current={orderRef ? STEPS.length - 1 : (STEP_AT[status] ?? 0)}
          complete={Boolean(orderRef)}
        />
      )}

      <SummaryCards>
        <SummaryCard
          icon={ClipboardList}
          label="Status"
          value={<StatusBadge tone={REQUEST_STATUS[status].tone}>{REQUEST_STATUS[status].label}</StatusBadge>}
          note={`Next: ${nextStep(status, orderRef)}`}
        />
        <SummaryCard
          icon={IndianRupee}
          label="Quotation"
          value={offered === null ? 'Not quoted' : formatInr(offered)}
          note={latest ? `Version ${latest.version} · ${QUOTE_STATUS[latest.status].label.toLowerCase()}` : 'No version yet'}
        />
        <SummaryCard
          icon={User}
          label="Customer"
          value={
            <Link
              href={routes.customer(request.customer.id)}
              className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-brand hover:underline"
            >
              {request.customer.name}
            </Link>
          }
          note={
            <>
              <span className="block break-all">{request.customer.email}</span>
              {formatPhone(request.customer.phoneE164)}
            </>
          }
        />
        <SummaryCard
          icon={CalendarDays}
          label="Needed by"
          value={<span className="font-semibold">{request.neededByDate ? formatDate(request.neededByDate) : 'Flexible'}</span>}
          note={
            <>
              {due && <span className={`block ${due.soon ? 'font-semibold text-warning' : ''}`}>{due.text}</span>}
              {KIND_LABEL[request.kind]} · {plural(request.quantity, 'piece')}
            </>
          }
        />
      </SummaryCards>
      <Flash message={flash} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="flex min-w-0 flex-col gap-6">

        <Panel title="What the customer asked for" description={`Submitted ${formatDateTime(request.createdAt)}`}>
          <p className="whitespace-pre-line">{request.description}</p>
          <div className="mt-4">
            <SummaryList
              items={[
                { label: 'Collection', value: request.collectionName ?? 'Not chosen' },
                { label: 'Quantity', value: request.quantity },
                { label: 'Size', value: request.requestedSize ?? 'Not given' },
                { label: 'Colours', value: request.preferredColours ?? 'Not given' },
                { label: 'Design wishes', value: request.designPreferences ?? 'Not given' },
                { label: 'Names or message', value: request.namesOrMessages ?? 'None' },
                { label: 'Needed by', value: request.neededByDate ? formatDate(request.neededByDate) : 'Flexible' },
              ]}
            />
          </div>
          <h3 className="mt-4 font-sans text-sm font-semibold">Reference photos</h3>
          {request.attachments.length === 0 ? (
            <p className="mt-1 text-sm text-text-muted">The customer did not attach any.</p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-2">
              {request.attachments.map((file, index) => (
                <li key={file.id}>
                  <a href={file.url} className="text-sm font-semibold text-brand underline" target="_blank" rel="noreferrer">
                    Photo {index + 1}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {(status === 'submitted' || status === 'under_review') && (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
              {status === 'submitted' && (
                <button
                  type="button"
                  className={buttonClass('secondary')}
                  onClick={() => {
                    setStatus('under_review');
                    addEvent('Marked as being reviewed');
                    showFlash('Marked as reviewing. The customer sees that you are working on it.');
                  }}
                >
                  Start review
                </button>
              )}
              <ConfirmDialog
                trigger="Decline request"
                triggerVariant="danger"
                danger
                requireReason
                title={`Decline ${request.ref}?`}
                description="The customer is told by email with your reason. Use this when the piece cannot be made."
                confirmLabel="Decline request"
                onConfirm={(reason) => {
                  setStatus('rejected');
                  addEvent('Declined by admin', reason);
                  setMessages((rows) => [...rows, { id: `m-${Date.now()}`, at: nowIso(), from: 'admin', body: reason }]);
                  showFlash('Request declined');
                }}
              />
            </div>
          )}
        </Panel>

        <Panel
          title="Quotations"
          description="A sent version never changes. To change the price, send a new version; the customer must accept it again."
        >
          {sorted.length === 0 ? (
            <p className="text-sm text-text-muted">No quotation yet.</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {sorted.map((item) => (
                <li key={item.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">Version {item.version}</p>
                    <StatusBadge tone={QUOTE_STATUS[item.status].tone}>{QUOTE_STATUS[item.status].label}</StatusBadge>
                  </div>
                  <p className="mt-2 text-sm">{item.description}</p>
                  {item.customerNote && <p className="mt-1 text-sm text-text-muted">Note: {item.customerNote}</p>}
                  <div className="mt-3">
                    <SummaryList
                      items={[
                        { label: 'Amount', value: formatInr(item.amountPaise) },
                        ...(item.discountPaise > 0 ? [{ label: 'Special discount', value: `− ${formatInr(item.discountPaise)}` }] : []),
                        { label: 'Customer pays', value: formatInr(item.amountPaise - item.discountPaise), strong: true },
                        { label: 'Valid until', value: item.validUntil ? formatDate(item.validUntil) : 'No limit' },
                        { label: 'Sent', value: item.sentAt ? formatDateTime(item.sentAt) : 'Not sent' },
                        ...(item.respondedAt ? [{ label: 'Customer replied', value: formatDateTime(item.respondedAt) }] : []),
                      ]}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}

          {status === 'accepted' && (
            <div className="mt-5 rounded-xl border border-success/40 bg-success/5 p-4 text-sm">
              <p className="font-semibold text-success">The customer accepted version {latest?.version}. It is locked.</p>
              {orderRef ? (
                <p className="mt-1">
                  Production, delivery and advance payments are handled on{' '}
                  <Link href={routes.order(orderRef)} className="font-semibold text-brand underline">
                    order {orderRef}
                  </Link>
                  .
                </p>
              ) : (
                <div className="mt-3">
                  <ConfirmDialog
                    trigger="Create order"
                    triggerVariant="primary"
                    title="Create an order from this quotation?"
                    description="The order uses the accepted amount. Record the advance on the order after this."
                    confirmLabel="Create order"
                    onConfirm={() => {
                      const ref = `NAT-NEW-${request.ref.slice(-4)}`;
                      setOrderRef(ref);
                      addEvent(`Order ${ref} created from version ${latest?.version}`);
                      showFlash(`Order ${ref} created`);
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {CAN_QUOTE.includes(status) && (
            <form
              method="post"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                writeVersion(false);
              }}
              className="mt-5 border-t border-border pt-5"
            >
              <h3 className="font-sans text-sm font-semibold">
                {editingDraft ? `Edit draft version ${editingDraft.version}` : `New quotation, version ${(latest?.version ?? 0) + 1}`}
              </h3>
              {quoteErrors.length > 0 && (
                <ul role="alert" className="mt-3 list-disc rounded-xl border border-danger/40 bg-danger/5 py-3 pl-8 pr-4 text-sm text-danger">
                  {quoteErrors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <TextField
                  label="Amount (₹)"
                  required
                  inputMode="decimal"
                  value={draft.amount}
                  onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
                  hint={request.kind === 'bulk' ? `For all ${request.quantity} pieces` : undefined}
                />
                <TextField
                  label="Special discount (₹)"
                  inputMode="decimal"
                  value={draft.discount}
                  onChange={(e) => setDraft({ ...draft, discount: e.target.value })}
                />
                <TextField
                  label="Valid until"
                  type="date"
                  required
                  min={addDays(todayInput(), 1)}
                  value={draft.validUntil}
                  onChange={(e) => setDraft({ ...draft, validUntil: e.target.value })}
                />
                <TextAreaField
                  label="What the price includes"
                  required
                  className="sm:col-span-3"
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
                <TextAreaField
                  label="Note to the customer"
                  className="sm:col-span-3"
                  value={draft.note}
                  onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                />
              </div>
              <p className="mt-3 text-sm">
                Customer pays: <strong className="tabular-nums">{customerPays === null ? '—' : formatInr(customerPays)}</strong>
              </p>
              {confirmingSend ? (
                <div role="group" aria-label="Confirm sending" className="mt-4 rounded-xl border border-warning/40 bg-warning/5 p-4 text-sm">
                  <p className="font-semibold">Send this quotation to {request.customer.name}?</p>
                  <p className="mt-1 text-text-muted">
                    After sending it cannot be edited.
                    {latest?.status === 'sent' && ` Version ${latest.version} will be replaced and can no longer be accepted.`}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className={buttonClass('primary')} onClick={() => writeVersion(true)}>
                      Yes, send it
                    </button>
                    <button type="button" className={buttonClass('secondary')} onClick={() => setConfirmingSend(false)}>
                      Back
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={buttonClass('primary')}
                    onClick={() => {
                      if (readDraft()) setConfirmingSend(true);
                    }}
                  >
                    Send to customer
                  </button>
                  <button type="submit" className={buttonClass('secondary')}>
                    Save draft
                  </button>
                </div>
              )}
            </form>
          )}
        </Panel>

        <Panel title="Messages with the customer" description="The customer sees these in their request page and by email.">
          {messages.length === 0 ? (
            <p className="text-sm text-text-muted">No messages yet.</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {messages.map((message) => (
                <li
                  key={message.id}
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    message.from === 'admin' ? 'ml-auto bg-brand text-brand-contrast' : 'bg-surface-muted'
                  }`}
                >
                  <p className="text-xs font-semibold opacity-80">
                    {message.from === 'admin' ? 'You' : request.customer.name} · {formatDateTime(message.at)}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{message.body}</p>
                </li>
              ))}
            </ol>
          )}
          <form
            {...previewSubmit((data, form) => {
              const body = text(data, 'message');
              if (!body) return;
              setMessages((rows) => [...rows, { id: `m-${Date.now()}`, at: nowIso(), from: 'admin', body }]);
              form.reset();
              showFlash('Message sent to the customer');
            })}
            className="mt-4 flex flex-col gap-3"
          >
            <TextAreaField label="Reply" name="message" required />
            <div>
              <button type="submit" className={buttonClass('secondary')}>
                Send reply
              </button>
            </div>
          </form>
        </Panel>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="Internal notes" description="Only admins see these.">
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
            <Timeline empty="No notes yet." entries={notes.map((note) => ({ id: note.id, at: note.at, title: note.body, by: 'Admin' }))} />
          </div>
        </Panel>

        <Panel title="History">
          <Timeline entries={events} />
        </Panel>
      </div>
      </div>
    </div>
  );
}
