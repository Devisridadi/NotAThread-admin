import { formatInr } from '@/shared/lib/format';
import type { MonthTotal } from '../types/summary';

/** Rounds the top of the scale up to a clean number so the gridlines read well. */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * power >= value) ?? 10;
  return step * power;
}

/** ₹1.2L or ₹45K. Written by hand because Intl compact output differs between Node and browsers. */
function compact(paise: number): string {
  const rupees = paise / 100;
  const trim = (value: number) => (Math.round(value * 10) / 10).toString();
  if (rupees >= 100_000) return `₹${trim(rupees / 100_000)}L`;
  if (rupees >= 1_000) return `₹${trim(rupees / 1_000)}K`;
  return `₹${Math.round(rupees)}`;
}

/**
 * One series, so no legend: the panel title names it. Each column shows its value on hover or focus,
 * and the same numbers sit in a table under "Show as a table".
 */
export function MonthlyChart({ months, title }: { months: MonthTotal[]; title: string }) {
  const max = niceMax(Math.max(...months.map((month) => month.salesPaise), 0));
  const ticks = [max, max / 2, 0];
  const best = months.reduce<MonthTotal | null>((top, month) => (!top || month.salesPaise > top.salesPaise ? month : top), null);

  if (months.length === 0) return <p className="text-sm text-text-muted">No sales in this period.</p>;

  return (
    <figure>
      <div className="flex gap-3" aria-hidden>
        <div className="flex h-52 flex-col justify-between pb-6 text-right text-xs tabular-nums text-text-muted">
          {ticks.map((tick) => (
            <span key={tick} className="-translate-y-1/2 first:translate-y-0 last:translate-y-1/2">
              {compact(tick)}
            </span>
          ))}
        </div>
        <div className="relative h-52 flex-1">
          <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
            {ticks.map((tick) => (
              <span key={tick} className="h-px bg-chart-grid" />
            ))}
          </div>
          <ol className="absolute inset-x-0 top-0 bottom-0 flex items-end justify-around gap-0.5">
            {months.map((month) => {
              const height = (month.salesPaise / max) * 100;
              return (
                <li key={month.key} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                  <div className="relative flex h-[calc(100%-1.5rem)] w-full items-end justify-center">
                    {month.key === best?.key && (
                      <span
                        className="absolute text-xs font-semibold tabular-nums text-text"
                        style={{ bottom: `calc(${height}% + 0.25rem)` }}
                      >
                        {compact(month.salesPaise)}
                      </span>
                    )}
                    <span className="block w-full max-w-6 rounded-t-[4px] bg-chart" style={{ height: `${height}%` }} />
                    <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-night px-2.5 py-1.5 text-xs text-text-inverse shadow group-hover:block">
                      {month.label}: {formatInr(month.salesPaise)} · {month.orders} orders
                    </span>
                  </div>
                  <span className="mt-1 h-5 text-xs text-text-muted">{month.label.split(' ')[0]}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <figcaption className="sr-only">{title}. The table below has the same numbers.</figcaption>
      <details className="mt-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">Show as a table</summary>
        <table className="mt-2 w-full text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="text-left text-text-muted">
              <th scope="col" className="py-1 font-semibold">
                Month
              </th>
              <th scope="col" className="py-1 text-right font-semibold">
                Orders
              </th>
              <th scope="col" className="py-1 text-right font-semibold">
                Sales
              </th>
            </tr>
          </thead>
          <tbody>
            {months.map((month) => (
              <tr key={month.key} className="border-t border-border">
                <th scope="row" className="py-1.5 text-left font-normal">
                  {month.label}
                </th>
                <td className="py-1.5 text-right tabular-nums">{month.orders}</td>
                <td className="py-1.5 text-right tabular-nums">{formatInr(month.salesPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
