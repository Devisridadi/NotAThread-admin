'use client';

import { localityLine } from '@nat/contracts/countries';
import { shopPaths } from '@nat/contracts/paths';
import type { AdminCustomer } from '@nat/contracts/identity/admin';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { adminRequest, problemsOf } from '@/shared/lib/admin-client';
import { formatDate, formatDateTime, formatPhone } from '@/shared/lib/format';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { Panel } from '@/shared/ui/panel';
import { StatusBadge } from '@/shared/ui/status-badge';
import { SummaryList } from '@/shared/ui/summary-list';

interface CustomerDetailProps {
  customer: AdminCustomer;
  /** Order and request tables, composed by the page from their modules. */
  orders: ReactNode;
  requests: ReactNode;
}

export function CustomerDetail({ customer, orders, requests }: CustomerDetailProps) {
  const router = useRouter();
  const [status, setStatus] = useState(customer.status);
  const [flash, showFlash] = useFlash();
  const [problems, setProblems] = useState<string[]>([]);

  /** Both actions are recorded in the audit log with their reason. */
  const act = async (call: () => Promise<AdminCustomer>, done: string) => {
    setProblems([]);
    try {
      setStatus((await call()).status);
      showFlash(done);
      router.refresh();
    } catch (error) {
      setProblems(problemsOf(error));
    }
  };
  const change = (next: 'active' | 'disabled', reason: string, done: string) =>
    void act(() => adminRequest<AdminCustomer>(shopPaths.admin.customerStatus(customer.id), { method: 'PATCH', body: { status: next, reason } }), done);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-6">
        <Flash message={flash} />
        {problems.length > 0 && (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
            {problems.join(' ')}
          </p>
        )}
        <Panel title="Orders" flush>
          {orders}
        </Panel>
        <Panel title="Custom and bulk requests" flush>
          {requests}
        </Panel>
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <Panel
          title="Contact"
          actions={
            <StatusBadge tone={status === 'active' ? 'success' : 'danger'}>{status === 'active' ? 'Active' : 'Disabled'}</StatusBadge>
          }
        >
          <SummaryList
            items={[
              { label: 'Email', value: <span className="break-all">{customer.email ?? 'Not added'}</span> },
              { label: 'Mobile', value: formatPhone(customer.mobileE164) },
              {
                label: 'Signs in with',
                value: [customer.hasPassword && 'Password', customer.hasGoogle && 'Google'].filter(Boolean).join(' and ') || 'Nothing set',
              },
              { label: 'Joined', value: formatDate(customer.createdAt) },
              { label: 'Last seen', value: customer.lastSeenAt ? formatDateTime(customer.lastSeenAt) : 'Never' },
            ]}
          />
        </Panel>
        <Panel title="Addresses">
          {customer.addresses.length === 0 ? (
            <p className="text-sm text-text-muted">No saved addresses.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {customer.addresses.map((address) => (
                <li key={address.id} className="text-sm">
                  <p className="font-semibold">
                    {address.label}
                    {address.isDefault && <span className="font-normal text-text-muted"> · default</span>}
                  </p>
                  <address className="not-italic text-text-muted">
                    {address.recipientName}, {address.line1}
                    {address.line2 && `, ${address.line2}`}, {localityLine(address)}
                    <br />
                    {formatPhone(address.phoneE164)}
                  </address>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Account">
          <div className="flex flex-col gap-3">
            {customer.email && status === 'active' && (
              <ConfirmDialog
                trigger="Send password reset email"
                requireReason
                title="Send a password reset link?"
                description={`The link goes to ${customer.email}. It works once, for 30 minutes.`}
                confirmLabel="Send the link"
                onConfirm={(reason) =>
                  void act(
                    () => adminRequest<AdminCustomer>(shopPaths.admin.customerReset(customer.id), { method: 'POST', body: { reason } }),
                    `A reset link is on its way to ${customer.email}.`,
                  )
                }
              />
            )}
            {status === 'active' ? (
              <ConfirmDialog
                trigger="Disable account"
                triggerVariant="danger"
                danger
                requireReason
                title={`Disable ${customer.name}'s account?`}
                description="They are signed out everywhere and cannot sign in or order. Their orders stay as they are."
                confirmLabel="Disable account"
                onConfirm={(reason) => change('disabled', reason, 'Account disabled and recorded in the audit log')}
              />
            ) : (
              <ConfirmDialog
                trigger="Enable account"
                requireReason
                title={`Enable ${customer.name}'s account again?`}
                confirmLabel="Enable account"
                onConfirm={(reason) => change('active', reason, 'Account enabled')}
              />
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
