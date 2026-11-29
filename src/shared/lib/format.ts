import type { IsoDateTime, Paise } from '@nat/contracts/entities';

const ZONE = 'Asia/Kolkata';

export function formatInr(paise: Paise): string {
  const digits = paise % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(paise / 100);
}

export function formatDate(iso: IsoDateTime): string {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: ZONE }).format(new Date(iso));
}

export function formatDateTime(iso: IsoDateTime): string {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: ZONE }).format(
    new Date(iso),
  );
}

/** Shows +91 numbers in the usual Indian grouping. */
export function formatPhone(e164: string | null): string {
  if (!e164) return 'Not added';
  const match = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return match ? `+91 ${match[1]} ${match[2]}` : e164;
}

/** Reads a rupee amount typed by the admin ("1,499.50") as whole paise, or null when it is not a number. */
export function parseRupees(value: FormDataEntryValue | null): Paise | null {
  if (typeof value !== 'string') return null;
  const clean = value.replace(/[,\s₹]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole = '0', fraction = ''] = clean.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

/** Paise as a plain rupee value for an input box. */
export function toRupeeInput(paise: Paise): string {
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}

/** Current time as an ISO string. Used only for sample records made in the browser. */
export function nowIso(): IsoDateTime {
  return new Date().toISOString();
}

/** Today's date in India as YYYY-MM-DD, for date inputs. */
export function todayInput(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date());
}

/** "3 items", "1 item". */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** The date part of an ISO time in India, for comparing with date inputs. */
export function indiaDate(iso: IsoDateTime): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date(iso));
}

/** Whole days from one YYYY-MM-DD date to another. Negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** "Today", "Yesterday", "4 days ago", or the date. Pass today from the server so both sides agree. */
export function age(iso: IsoDateTime, today: string): string {
  const days = daysBetween(indiaDate(iso), today);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDate(iso);
}
