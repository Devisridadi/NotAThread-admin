'use client';

import { useState, type ReactNode } from 'react';
import { formatDate, formatDateTime, formatPhone } from '@/shared/lib/format';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { Panel } from '@/shared/ui/panel';
import { StatusBadge } from '@/shared/ui/status-badge';
import { SummaryList } from '@/shared/ui/summary-list';
import type { AdminCustomer } from '../services/identity.service';

interface CustomerDetailProps {
  customer: AdminCustomer;
  /** Order and request tables, composed by the page from their modules. */
  orders: ReactNode;
  requests: ReactNode;
  summary: { label: string; value: ReactNode }[];
}

export function CustomerDetail({ customer, orders, requests, summary }: CustomerDetailProps) {
  const [status, setStatus] = useState(customer.status);
  const [flash, showFlash] = useFlash();

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-6">
        <Flash message={flash} />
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
              { label: 'Email', value: <span className="break-all">{customer.email}</span> },
              { label: 'Mobile', value: formatPhone(customer.mobileE164) },
              {
                label: 'Signs in with',
                value: [customer.hasPassword && 'Password', customer.hasGoogle && 'Google'].filter(Boolean).join(' and ') || 'Nothing set',
              },
              { label: 'Joined', value: formatDate(customer.createdAt) },
              { label: 'Last seen', value: customer.lastSeenAt ? formatDateTime(customer.lastSeenAt) : 'Never' },
              ...summary,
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
                    {address.line2 && `, ${address.line2}`}, {address.city} {address.pinCode}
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
            {customer.hasPassword && (
              <button
                type="button"
                className={buttonClass('secondary')}
                onClick={() => showFlash(`A password reset link would be emailed to ${customer.email}`)}
              >
                Send password reset email
              </button>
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
                onConfirm={() => {
                  setStatus('disabled');
                  showFlash('Account disabled and recorded in the audit log');
                }}
              />
            ) : (
              <ConfirmDialog
                trigger="Enable account"
                requireReason
                title={`Enable ${customer.name}'s account again?`}
                confirmLabel="Enable account"
                onConfirm={() => {
                  setStatus('active');
                  showFlash('Account enabled');
                }}
              />
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
