'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatDate, formatInr, formatPhone } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { EmptyState } from '@/shared/ui/empty-state';
import { FilterTabs } from '@/shared/ui/filter-tabs';
import { Panel } from '@/shared/ui/panel';
import { SearchBox } from '@/shared/ui/search-box';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Table, Td, Th } from '@/shared/ui/table';
import type { AdminCustomer } from '../services/identity.service';

export interface CustomerStats {
  orders: number;
  spentPaise: number;
  requests: number;
}

interface CustomerListProps {
  customers: AdminCustomer[];
  stats: Record<string, CustomerStats>;
}

export function CustomerList({ customers, stats }: CustomerListProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'buyers' | 'new' | 'disabled'>('all');

  const visible = customers.filter((customer) => {
    const own = stats[customer.id];
    if (filter === 'buyers' && !own?.orders) return false;
    if (filter === 'new' && own?.orders) return false;
    if (filter === 'disabled' && customer.status !== 'disabled') return false;
    const q = query.trim().toLowerCase().replace(/\s/g, '');
    if (!q) return true;
    return [customer.name.toLowerCase().replace(/\s/g, ''), customer.email.toLowerCase(), customer.mobileE164 ?? ''].some((value) =>
      value.includes(q),
    );
  });

  return (
    <Panel flush>
      <div className="flex flex-col gap-4 border-b border-border p-5 md:flex-row md:items-end md:justify-between">
        <SearchBox label="Search customers" value={query} onChange={setQuery} placeholder="Name, email or mobile" className="md:w-96" />
        <FilterTabs
          label="Customer filter"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: customers.length },
            { value: 'buyers', label: 'Have ordered' },
            { value: 'new', label: 'No orders yet' },
            { value: 'disabled', label: 'Disabled' },
          ]}
        />
      </div>
      {visible.length === 0 ? (
        <EmptyState title="No customers match" />
      ) : (
        <Table caption="Customers" minWidth="52rem">
          <thead>
            <tr>
              <Th>Customer</Th>
              <Th>Mobile</Th>
              <Th>City</Th>
              <Th className="text-right">Orders</Th>
              <Th className="text-right">Spent</Th>
              <Th>Joined</Th>
              <Th>Account</Th>
            </tr>
          </thead>
          <tbody>
            {visible.map((customer) => {
              const own = stats[customer.id];
              return (
                <tr key={customer.id} className="hover:bg-surface-muted/30">
                  <Td>
                    <Link href={routes.customer(customer.id)} className="font-semibold text-brand hover:underline">
                      {customer.name}
                    </Link>
                    <p className="break-all text-xs text-text-muted">{customer.email}</p>
                  </Td>
                  <Td className="whitespace-nowrap">{formatPhone(customer.mobileE164)}</Td>
                  <Td>{customer.addresses[0]?.city ?? 'No address'}</Td>
                  <Td className="text-right tabular-nums">
                    {own?.orders ?? 0}
                    {own?.requests ? <p className="text-xs text-text-muted">{own.requests} requests</p> : null}
                  </Td>
                  <Td className="text-right tabular-nums">{formatInr(own?.spentPaise ?? 0)}</Td>
                  <Td>{formatDate(customer.createdAt)}</Td>
                  <Td>
                    <StatusBadge tone={customer.status === 'active' ? 'success' : 'danger'}>
                      {customer.status === 'active' ? 'Active' : 'Disabled'}
                    </StatusBadge>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </Panel>
  );
}
