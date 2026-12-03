import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CircleCheck,
  Hammer,
  Inbox,
  IndianRupee,
  type LucideIcon,
  MailWarning,
  PencilRuler,
  Receipt,
  Scissors,
  ShoppingBag,
  Star,
  Truck,
  Wallet,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatInr, plural } from '@/shared/lib/format';
import { Panel } from '@/shared/ui/panel';
import { ProductPicture } from '@/shared/ui/product-picture';
import type { ReportSummary } from '@nat/contracts/reporting';
import { METHOD_LABEL, monthBefore, stagesOf } from '../types/summary';
import { MonthlyChart } from './monthly-chart';

export type AttentionKind = 'order' | 'request' | 'review' | 'stock' | 'material' | 'enquiry' | 'email';

export interface AttentionItem {
  kind: AttentionKind;
  /** Shown after the number: [one, many], such as ['new order', 'new orders']. */
  label: [string, string];
  /** What to do, shown under the label. */
  action: string;
  count: number;
  href: string;
  urgent?: boolean;
}

const ATTENTION_ICON: Record<AttentionKind, LucideIcon> = {
  order: ShoppingBag,
  request: PencilRuler,
  review: Star,
  stock: Boxes,
  material: Scissors,
  enquiry: Inbox,
  email: MailWarning,
};

interface DashboardViewProps {
  summary: ReportSummary;
  /** This month in India, YYYY-MM. */
  month: string;
  attention: AttentionItem[];
  /** Latest orders, composed by the page from the orders module. */
  recentOrders: ReactNode;
  links: { orders: string; reports: string; products: string };
}

function Change({ now, before }: { now: number; before: number }) {
  if (before === 0) return <span className="text-text-muted">No sales last month</span>;
  const percent = Math.round(((now - before) / before) * 100);
  const up = percent >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-1 font-semibold ${up ? 'text-success' : 'text-danger'}`}>
      <Icon aria-hidden className="size-4" />
      {up ? 'Up' : 'Down'} {Math.abs(percent)}% on last month
    </span>
  );
}

interface KpiProps {
  icon: LucideIcon;
  label: string;
  value: string;
  note: ReactNode;
}

function Kpi({ icon: Icon, label, value, note }: KpiProps) {
  return (
    <div className="flex gap-4 rounded-2xl border border-border bg-surface p-5">
      <span aria-hidden className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-brand">
        <Icon className="size-6" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-text-muted">{label}</p>
        <p className="mt-0.5 text-3xl font-semibold tabular-nums text-text">{value}</p>
        <div className="mt-1 text-sm">{note}</div>
      </div>
    </div>
  );
}

export function DashboardView({ summary, month, attention, recentOrders, links }: DashboardViewProps) {
  const waiting = attention.filter((item) => item.count > 0);
  const thisMonth = summary.months.find((item) => item.key === month);
  const lastMonth = summary.months.find((item) => item.key === monthBefore(month));
  const at = stagesOf(summary);
  const { kept } = at;
  // Whole rupees: paise on an average only add noise.
  const average = kept > 0 ? Math.round(summary.salesPaise / kept / 100) * 100 : 0;
  const owed = summary.collectedPaise + summary.outstandingPaise;
  const collectedShare = owed > 0 ? Math.round((summary.collectedPaise / owed) * 100) : 0;
  const topRevenue = summary.bestSellers[0]?.revenuePaise ?? 1;

  const stages = [
    { label: 'To confirm', count: at.pending, icon: Receipt, hint: 'Placed, waiting for you' },
    { label: 'Being made', count: at.making, icon: Hammer, hint: 'In production or checking' },
    { label: 'Delivery', count: at.delivering, icon: Truck, hint: 'Ready or on the way' },
    { label: 'Delivered', count: at.completed, icon: CircleCheck, hint: 'Finished' },
    { label: 'Cancelled', count: at.cancelled, icon: XCircle, hint: 'Not going ahead' },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* 1. What needs doing comes first. */}
      <section aria-labelledby="needs-you">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="needs-you" className="font-sans text-lg font-semibold">
            Needs you today
          </h2>
          <p className="text-sm text-text-muted">
            {waiting.length === 0 ? 'Nothing waiting. All clear.' : `${plural(waiting.length, 'thing')} to look at`}
          </p>
        </div>
        {waiting.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {waiting.map((item) => {
              const Icon = ATTENTION_ICON[item.kind];
              return (
                <li key={item.kind}>
                  <Link
                    href={item.href}
                    className={`group flex h-full items-center gap-4 rounded-2xl border bg-surface p-4 transition-colors hover:border-brand ${
                      item.urgent ? 'border-l-4 border-border border-l-danger' : 'border-border'
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl ${
                        item.urgent ? 'bg-danger/10 text-danger' : 'bg-surface-muted text-brand'
                      }`}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className="text-2xl font-semibold tabular-nums">{item.count}</span>
                        <span className="font-semibold">{item.count === 1 ? item.label[0] : item.label[1]}</span>
                      </span>
                      <span className="block text-sm text-text-muted">{item.action}</span>
                    </span>
                    <ArrowRight aria-hidden className="size-5 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 2. Money at a glance. */}
      <section aria-labelledby="money">
        <h2 id="money" className="mb-3 font-sans text-lg font-semibold">
          This month
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 min-[1400px]:grid-cols-4">
          <Kpi
            icon={IndianRupee}
            label={`Sales in ${thisMonth?.label ?? 'this month'}`}
            value={formatInr(thisMonth?.salesPaise ?? 0)}
            note={<Change now={thisMonth?.salesPaise ?? 0} before={lastMonth?.salesPaise ?? 0} />}
          />
          <Kpi
            icon={ShoppingBag}
            label="Orders this month"
            value={String(thisMonth?.orders ?? 0)}
            note={<span className="text-text-muted">{lastMonth ? `${lastMonth.orders} last month` : 'None last month'}</span>}
          />
          <Kpi
            icon={Receipt}
            label="Average order"
            value={formatInr(average)}
            note={<span className="text-text-muted">Across {plural(kept, 'order')} so far</span>}
          />
          <Kpi
            icon={Wallet}
            label="Still to collect"
            value={formatInr(summary.outstandingPaise)}
            note={<span className="text-text-muted">Balances due on open orders</span>}
          />
        </div>
      </section>

      {/* 3. Where every order is. */}
      <section aria-labelledby="pipeline">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="pipeline" className="font-sans text-lg font-semibold">
            Where orders are
          </h2>
          <Link href={links.orders} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand hover:underline">
            All {summary.orders} orders <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <ol className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {stages.map((stage, index) => (
            <li key={stage.label} className="relative rounded-2xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <stage.icon aria-hidden className="size-5 text-text-muted" />
                <span className="text-xs font-semibold text-text-muted">{index < 4 ? `Step ${index + 1}` : ''}</span>
              </div>
              <p className="mt-3 text-3xl font-semibold tabular-nums">{stage.count}</p>
              <p className="font-semibold">{stage.label}</p>
              <p className="text-xs text-text-muted">{stage.hint}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. Trends and money detail. */}
      <div className="grid items-start gap-6 xl:grid-cols-3">
        <Panel
          title="Sales by month"
          description="Value of orders placed each month, not counting cancelled ones."
          className="xl:col-span-2"
          actions={
            <Link href={links.reports} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand hover:underline">
              Reports <ArrowRight aria-hidden className="size-4" />
            </Link>
          }
        >
          <MonthlyChart months={summary.months} title="Sales by month" />
        </Panel>

        <Panel title="Payments" description="All orders so far.">
          <p className="text-sm text-text-muted">Collected so far</p>
          <p className="text-3xl font-semibold tabular-nums">{formatInr(summary.collectedPaise)}</p>
          <div className="mt-3" aria-hidden>
            <div className="flex h-3 overflow-hidden rounded-full bg-surface-muted">
              <span className="h-full rounded-full bg-chart" style={{ width: `${collectedShare}%` }} />
            </div>
          </div>
          <p className="mt-2 text-sm">
            <strong>{collectedShare}%</strong> of {formatInr(owed)} received · {formatInr(summary.outstandingPaise)} still to collect
          </p>
          <dl className="mt-5 divide-y divide-border border-t border-border text-sm">
            {summary.byMethod.map((row) => (
              <div key={row.method} className="flex justify-between py-2.5">
                <dt className="text-text-muted">Paid by {METHOD_LABEL[row.method]}</dt>
                <dd className="tabular-nums">{formatInr(row.paise)}</dd>
              </div>
            ))}
            <div className="flex justify-between py-2.5">
              <dt className="text-text-muted">Refunded</dt>
              <dd className="tabular-nums">{formatInr(summary.refundedPaise)}</dd>
            </div>
          </dl>
        </Panel>
      </div>

      {/* 5. Latest activity. */}
      <div className="grid items-start gap-6 xl:grid-cols-3">
        <Panel
          title="Latest orders"
          flush
          className="xl:col-span-2"
          actions={
            <Link href={links.orders} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand hover:underline">
              All orders <ArrowRight aria-hidden className="size-4" />
            </Link>
          }
        >
          {recentOrders}
        </Panel>

        <Panel
          title="Best sellers"
          description="By sales value, all orders so far."
          actions={
            <Link href={links.products} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand hover:underline">
              Products <ArrowRight aria-hidden className="size-4" />
            </Link>
          }
        >
          {summary.bestSellers.length === 0 && <p className="text-sm text-text-muted">No sales yet.</p>}
          <ol className="flex flex-col gap-4">
            {summary.bestSellers.slice(0, 5).map((row, index) => (
              <li key={row.product} className="flex items-start gap-3">
                <ProductPicture name={row.product} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-semibold">
                      <span className="text-text-muted tabular-nums">{index + 1}.</span> {row.product}
                    </span>
                    <span className="tabular-nums">{formatInr(row.revenuePaise)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2" aria-hidden>
                    <div className="h-2 flex-1 rounded-full bg-surface-muted">
                      <span
                        className="block h-full rounded-full bg-chart"
                        style={{ width: `${Math.max((row.revenuePaise / topRevenue) * 100, 3)}%` }}
                      />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-text-muted">{plural(row.quantity, 'piece')} sold</p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
