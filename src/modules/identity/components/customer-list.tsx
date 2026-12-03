'use client';

import { IndianRupee, ShoppingBag, UserPlus, UserX, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { formatDate, formatInr, formatPhone, plural } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { EmptyState } from '@/shared/ui/empty-state';
import { ListCard } from '@/shared/ui/list-card';
import { Records } from '@/shared/ui/records';
import { StageCards } from '@/shared/ui/stage-cards';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Thumb } from '@/shared/ui/thumb';
import type { AdminCustomer } from '@nat/contracts/identity/admin';

export interface CustomerStats {
  orders: number;
  spentPaise: number;
  duePaise: number;
  requests: number;
}

type Filter = 'all' | 'buyers' | 'due' | 'new' | 'disabled';
type Sort = 'joined' | 'name' | 'spent' | 'due';

interface CustomerListProps {
  customers: AdminCustomer[];
  stats: Record<string, CustomerStats>;
}

export function CustomerList({ customers, stats }: CustomerListProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('joined');

  const orders = (customer: AdminCustomer) => stats[customer.id]?.orders ?? 0;
  const spent = (customer: AdminCustomer) => stats[customer.id]?.spentPaise ?? 0;
  const due = (customer: AdminCustomer) => stats[customer.id]?.duePaise ?? 0;
  const matches = (customer: AdminCustomer, key: Filter) => {
    if (key === 'buyers') return orders(customer) > 0;
    if (key === 'due') return due(customer) > 0;
    if (key === 'new') return orders(customer) === 0;
    if (key === 'disabled') return customer.status === 'disabled';
    return true;
  };
  const count = (key: Filter) => customers.filter((customer) => matches(customer, key)).length;
  const dueTotal = customers.reduce((sum, customer) => sum + due(customer), 0);

  const visible = customers
    .filter((customer) => {
      if (!matches(customer, filter)) return false;
      const q = query.trim().toLowerCase().replace(/\s/g, '');
      if (!q) return true;
      return [customer.name.toLowerCase().replace(/\s/g, ''), customer.email?.toLowerCase() ?? '', customer.mobileE164 ?? ''].some(
        (value) => value.includes(q),
      );
    })
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'spent') return spent(b) - spent(a);
      if (sort === 'due') return due(b) - due(a);
      return b.createdAt.localeCompare(a.createdAt);
    });

  return (
    <div className="flex flex-col gap-6">
      <StageCards<Filter>
        label="Show customers"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All customers', hint: 'Everyone with an account', icon: Users, count: customers.length },
          { value: 'buyers', label: 'Have ordered', hint: 'At least one order', icon: ShoppingBag, count: count('buyers') },
          { value: 'due', label: 'Owe money', hint: `${formatInr(dueTotal)} to collect`, icon: IndianRupee, count: count('due') },
          { value: 'new', label: 'No orders yet', hint: 'Signed up only', icon: UserPlus, count: count('new') },
          { value: 'disabled', label: 'Disabled', hint: 'Cannot sign in', icon: UserX, count: count('disabled') },
        ]}
      />

      <ListCard
        label="Customer list"
        search={{ label: 'Search customers', value: query, onChange: setQuery, placeholder: 'Name, email or mobile' }}
        sort={{
          value: sort,
          onChange: setSort,
          options: [
            { value: 'joined', label: 'Newest first' },
            { value: 'name', label: 'Name A to Z' },
            { value: 'spent', label: 'Paid the most' },
            { value: 'due', label: 'Owes the most' },
          ],
        }}
        summary={
          <>
            Showing <strong className="text-text">{plural(visible.length, 'customer')}</strong>
          </>
        }
        onClear={
          query || filter !== 'all'
            ? () => {
                setQuery('');
                setFilter('all');
              }
            : undefined
        }
      >
        {visible.length === 0 ? (
          <EmptyState title="No customers match">Try another card, or clear the search.</EmptyState>
        ) : (
          <Records
            caption="Customers"
            rows={visible}
            rowKey={(customer) => customer.id}
            minWidth="56rem"
            columns={[
              {
                header: 'Customer',
                cell: (customer) => (
                  <div className="flex items-center gap-3">
                    <Thumb name={customer.name} size="sm" />
                    <div className="min-w-0">
                      <Link href={routes.customer(customer.id)} className="font-semibold text-brand hover:underline">
                        {customer.name}
                      </Link>
                      <p className="break-all text-xs text-text-muted">{customer.email ?? 'No email'}</p>
                    </div>
                  </div>
                ),
              },
              {
                header: 'Contact',
                cell: (customer) => (
                  <>
                    <span className="whitespace-nowrap">{formatPhone(customer.mobileE164)}</span>
                    <p className="text-xs text-text-muted">{customer.addresses[0]?.city ?? 'No address'}</p>
                  </>
                ),
              },
              {
                header: 'Orders',
                align: 'right',
                cell: (customer) => {
                  const requests = stats[customer.id]?.requests ?? 0;
                  return (
                    <>
                      {orders(customer)}
                      {requests > 0 && <p className="text-xs text-text-muted">{plural(requests, 'request')}</p>}
                    </>
                  );
                },
              },
              {
                header: 'Paid',
                align: 'right',
                cell: (customer) => (
                  <>
                    <span className="font-semibold">{formatInr(spent(customer))}</span>
                    {due(customer) > 0 && <p className="text-xs font-semibold text-warning">{formatInr(due(customer))} due</p>}
                  </>
                ),
              },
              {
                header: 'Account',
                cell: (customer) => (
                  <>
                    <StatusBadge tone={customer.status === 'active' ? 'success' : 'danger'}>
                      {customer.status === 'active' ? 'Active' : 'Disabled'}
                    </StatusBadge>
                    <p className="mt-1 text-xs text-text-muted">Joined {formatDate(customer.createdAt)}</p>
                  </>
                ),
              },
              {
                header: 'Open',
                action: true,
                cell: (customer) => (
                  <Link href={routes.customer(customer.id)} className={buttonClass('secondary', 'whitespace-nowrap')}>
                    Open<span className="sr-only"> {customer.name}</span>
                  </Link>
                ),
              },
            ]}
          />
        )}
      </ListCard>
    </div>
  );
}
