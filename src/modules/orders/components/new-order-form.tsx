'use client';

import { COUNTRIES, HOME_COUNTRY } from '@nat/contracts/countries';
import type { Address, Uuid } from '@nat/contracts/entities';
import type { PaymentMethod } from '@nat/contracts/enums';
import { DIRECT_SOURCES, MANUAL_ORDER_MAX_LINES, manualOrderSchema, type AdminOrder, type DirectSource } from '@nat/contracts/orders';
import { shopPaths } from '@nat/contracts/paths';
import { Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { adminRequest, problemsOf } from '@/shared/lib/admin-client';
import { formatInr, formatPhone, parseRupees, toRupeeInput } from '@/shared/lib/format';
import { routes } from '@/shared/lib/routes';
import { buttonClass } from '@/shared/ui/button-styles';
import { ProductPicture } from '@/shared/ui/product-picture';
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { SearchBox } from '@/shared/ui/search-box';
import { SummaryList } from '@/shared/ui/summary-list';
import { ORDER_SOURCE } from '../types/labels';

/** A customer the shop already has, as far as this form needs one. */
export interface BuyerChoice {
  id: Uuid;
  name: string;
  email: string | null;
  mobileE164: string | null;
  addresses: Address[];
}

export interface ProductChoice {
  variantId: Uuid;
  label: string;
  pricePaise: number;
  /** Pieces on the shelf, or null for pieces made to order. */
  stock: number | null;
}

interface Line {
  key: number;
  /** A variant id, `typed` for something not in the list, or empty while nothing is chosen. */
  product: string;
  name: string;
  quantity: string;
  price: string;
}

const TYPED = 'typed';
const emptyLine = (key: number): Line => ({ key, product: '', name: '', quantity: '1', price: '' });

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'upi_offline', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'cash', label: 'Cash' },
  { value: 'other', label: 'Other' },
];

const emptyAddress = { recipientName: '', phone: '', line1: '', line2: '', landmark: '', city: '', state: '', pinCode: '', countryCode: HOME_COUNTRY };

const addressFrom = (saved: Address) => ({
  recipientName: saved.recipientName,
  phone: saved.phoneE164,
  line1: saved.line1,
  line2: saved.line2 ?? '',
  landmark: saved.landmark ?? '',
  city: saved.city,
  state: saved.state,
  pinCode: saved.pinCode,
  countryCode: saved.countryCode,
});

const startingAddress = (buyer: BuyerChoice | null) => {
  const saved = buyer?.addresses.find((item) => item.isDefault) ?? buyer?.addresses[0];
  return saved ? addressFrom(saved) : emptyAddress;
};

/** What to call the part of the form a server or schema problem belongs to. */
const FIELD: Record<string, string> = {
  'customer.name': 'Customer name',
  'customer.mobile': 'Customer mobile',
  'customer.email': 'Customer email',
  'address.recipientName': 'Recipient name',
  'address.phone': 'Delivery phone',
  'address.line1': 'Address',
  'address.city': 'City',
  'address.state': 'State',
  'address.pinCode': 'PIN or postal code',
  'payment.amountPaise': 'Amount received',
};

export function NewOrderForm({ products, initialBuyer }: { products: ProductChoice[]; initialBuyer: BuyerChoice | null }) {
  const router = useRouter();
  const [source, setSource] = useState<DirectSource>('whatsapp');

  const [mode, setMode] = useState<'new' | 'existing'>(initialBuyer ? 'existing' : 'new');
  const [buyer, setBuyer] = useState<BuyerChoice | null>(initialBuyer);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<BuyerChoice[]>([]);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');

  const [lines, setLines] = useState<Line[]>([emptyLine(1)]);
  const nextKey = useRef(2);
  const [address, setAddress] = useState(() => startingAddress(initialBuyer));
  const [charge, setCharge] = useState('');
  const [paid, setPaid] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('upi_offline');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [emailCustomer, setEmailCustomer] = useState(true);

  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  /** The same order sent twice (a lost answer, a second click) is made once. */
  const sent = useRef<{ body: string; key: string } | null>(null);

  useEffect(() => {
    if (mode !== 'existing' || buyer) return;
    let current = true;
    const wait = setTimeout(() => {
      const search = query.trim() ? `&q=${encodeURIComponent(query.trim())}` : '';
      adminRequest<BuyerChoice[]>(`${shopPaths.admin.customers}?pageSize=8${search}`)
        .then((rows) => current && setFound(rows))
        .catch((error) => current && setProblems(problemsOf(error)));
    }, 300);
    return () => {
      current = false;
      clearTimeout(wait);
    };
  }, [mode, buyer, query]);

  const choose = (next: BuyerChoice | null) => {
    setBuyer(next);
    setAddress(startingAddress(next));
    setEmail('');
  };

  const editLine = (key: number, change: Partial<Line>) => setLines((all) => all.map((line) => (line.key === key ? { ...line, ...change } : line)));

  const subtotal = lines.reduce((sum, line) => sum + (parseRupees(line.price) ?? 0) * (Number(line.quantity) || 0), 0);
  const chargePaise = charge.trim() ? parseRupees(charge) : null;
  const total = subtotal + (chargePaise ?? 0);
  const hasEmail = Boolean((mode === 'existing' && buyer?.email) || email.trim());
  const indian = address.countryCode === HOME_COUNTRY;
  const field = (name: keyof typeof emptyAddress) => ({
    value: address[name],
    onChange: (event: { target: { value: string } }) => setAddress((all) => ({ ...all, [name]: event.target.value })),
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const wrong: string[] = [];
    if (mode === 'existing' && !buyer) wrong.push('Choose the customer, or add a new one.');
    lines.forEach((line, index) => {
      if (!line.product) wrong.push(`Item ${index + 1}: choose a product.`);
      else if (parseRupees(line.price) === null) wrong.push(`Item ${index + 1}: enter the price in rupees.`);
    });
    if (charge.trim() && chargePaise === null) wrong.push('Delivery charge: enter a rupee amount, such as 150, or 0 for free.');
    const paidPaise = paid.trim() ? parseRupees(paid) : null;
    if (paid.trim() && paidPaise === null) wrong.push('Amount received: enter a rupee amount, or leave it empty.');
    if (paidPaise !== null && paidPaise > total) wrong.push(`Amount received cannot be more than the total, ${formatInr(total)}.`);
    if (wrong.length > 0) return setProblems(wrong);

    const person = mode === 'existing' ? buyer! : null;
    const body = {
      source,
      customer: person ? { id: person.id, email: person.email ? undefined : email } : { name, mobile, email },
      address: {
        ...address,
        label: 'Delivery',
        // Left empty, the parcel goes to the customer themselves.
        recipientName: address.recipientName.trim() || (person?.name ?? name),
        phone: address.phone.trim() || (person ? (person.mobileE164 ?? '') : mobile),
      },
      items: lines.map((line) => ({
        ...(line.product === TYPED ? { name: line.name } : { variantId: line.product }),
        quantity: Number(line.quantity),
        unitPricePaise: parseRupees(line.price)!,
      })),
      deliveryChargePaise: chargePaise,
      payment: paidPaise ? { amountPaise: paidPaise, method, reference } : null,
      note,
      emailCustomer: hasEmail && emailCustomer,
    };
    const checked = manualOrderSchema.safeParse(body);
    if (!checked.success) {
      return setProblems([
        ...new Set(
          checked.error.issues.map((issue) => {
            const path = issue.path.join('.');
            if (path.startsWith('items.')) return `Item ${Number(issue.path[1]) + 1}: check the name, quantity and price.`;
            return FIELD[path] ? `${FIELD[path]}: ${issue.message}` : issue.message;
          }),
        ),
      ]);
    }

    const text = JSON.stringify(body);
    if (sent.current?.body !== text) sent.current = { body: text, key: crypto.randomUUID() };
    setBusy(true);
    setProblems([]);
    try {
      const order = await adminRequest<AdminOrder>(shopPaths.admin.orders, { method: 'POST', body, headers: { 'Idempotency-Key': sent.current.key } });
      router.push(routes.order(order.ref));
      router.refresh();
    } catch (error) {
      setProblems(problemsOf(error));
      setBusy(false);
    }
  };

  return (
    <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-6">
      <Panel title="Customer">
        <div className="flex flex-col gap-4">
          <SelectField
            label="Where did they order?"
            value={source}
            onChange={(event) => setSource(event.target.value as DirectSource)}
            options={DIRECT_SOURCES.map((value) => ({ value, label: ORDER_SOURCE[value] }))}
            className="sm:max-w-xs"
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Customer">
            {(['new', 'existing'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => {
                  setMode(value);
                  choose(null);
                }}
                className={buttonClass(mode === value ? 'primary' : 'secondary')}
              >
                {value === 'new' ? 'New customer' : 'Existing customer'}
              </button>
            ))}
          </div>

          {mode === 'new' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Name" required value={name} onChange={(event) => setName(event.target.value)} maxLength={100} />
              <TextField
                label="Mobile (WhatsApp number)"
                required
                type="tel"
                value={mobile}
                onChange={(event) => setMobile(event.target.value)}
                hint="For other countries start with + and the country code."
              />
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                hint="With an email they can set a password and see the order on the website."
                className="sm:col-span-2"
              />
            </div>
          ) : buyer ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3">
                <div className="min-w-0 text-sm">
                  <p className="font-semibold">{buyer.name}</p>
                  <p className="break-all text-text-muted">
                    {formatPhone(buyer.mobileE164)} · {buyer.email ?? 'No email'}
                  </p>
                </div>
                <button type="button" onClick={() => choose(null)} className={buttonClass('secondary')}>
                  Change
                </button>
              </div>
              {!buyer.email && <TextField label="Add their email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <SearchBox label="Find the customer" value={query} onChange={setQuery} placeholder="Name, mobile or email" />
              {found.length === 0 ? (
                <p className="text-sm text-text-muted">No customers found.</p>
              ) : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {found.map((item) => (
                    <li key={item.id}>
                      <button type="button" onClick={() => choose(item)} className="block min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-surface-muted/40">
                        <span className="font-semibold">{item.name}</span>
                        <span className="block text-xs text-text-muted">
                          {formatPhone(item.mobileE164)} · {item.email ?? 'No email'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </Panel>

      <Panel title="Items sold" description="Change a price if you agreed a different one.">
        <div className="flex flex-col gap-4">
          {lines.map((line, index) => {
            const chosen = products.find((item) => item.variantId === line.product);
            return (
              <fieldset key={line.key} className="grid gap-3 border-b border-border pb-4 sm:grid-cols-[minmax(0,1fr)_6rem_9rem_auto] sm:items-start">
                <legend className="sr-only">Item {index + 1}</legend>
                <div className="flex min-w-0 flex-col gap-3">
                  <SelectField
                    label={`Product ${index + 1}`}
                    required
                    placeholder="Choose a product"
                    value={line.product}
                    onChange={(event) => {
                      const next = products.find((item) => item.variantId === event.target.value);
                      editLine(line.key, { product: event.target.value, price: next ? toRupeeInput(next.pricePaise) : '' });
                    }}
                    options={[{ value: TYPED, label: 'Something not in the list' }, ...products.map((item) => ({ value: item.variantId, label: item.label }))]}
                    hint={chosen ? (chosen.stock === null ? 'Made to order' : `${chosen.stock} in stock`) : undefined}
                  />
                  {chosen && (
                    <div className="flex items-center gap-3">
                      <ProductPicture id={chosen.variantId} name={chosen.label} size="lg" />
                      <p className="text-sm text-text-muted">{chosen.label}</p>
                    </div>
                  )}
                  {line.product === TYPED && (
                    <TextField label="What was sold" required value={line.name} onChange={(event) => editLine(line.key, { name: event.target.value })} maxLength={120} />
                  )}
                </div>
                <TextField label="Quantity" required type="number" min={1} max={100} value={line.quantity} onChange={(event) => editLine(line.key, { quantity: event.target.value })} />
                <TextField label="Price each (₹)" required inputMode="decimal" value={line.price} onChange={(event) => editLine(line.key, { price: event.target.value })} />
                <button
                  type="button"
                  disabled={lines.length === 1}
                  onClick={() => setLines((all) => all.filter((item) => item.key !== line.key))}
                  className={buttonClass('quiet', 'sm:mt-6 disabled:opacity-40')}
                >
                  <Trash2 aria-hidden className="size-4" />
                  <span className="sm:sr-only">Remove item {index + 1}</span>
                </button>
              </fieldset>
            );
          })}
          <div>
            <button
              type="button"
              disabled={lines.length >= MANUAL_ORDER_MAX_LINES}
              onClick={() => setLines((all) => [...all, emptyLine(nextKey.current++)])}
              className={buttonClass('secondary')}
            >
              <Plus aria-hidden className="size-4" />
              Add another item
            </button>
          </div>
        </div>
      </Panel>

      <Panel title="Delivery address">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Recipient name" {...field('recipientName')} hint="Empty means the customer." />
          <TextField label="Delivery phone" type="tel" {...field('phone')} hint="Empty means the customer's mobile." />
          <TextField label="Flat, house or building" required className="sm:col-span-2" {...field('line1')} />
          <TextField label="Street or area" {...field('line2')} />
          <TextField label="Landmark" {...field('landmark')} />
          <SelectField label="Country" options={COUNTRIES.map((item) => ({ value: item.code, label: item.name }))} {...field('countryCode')} />
          <TextField label="City" required {...field('city')} />
          <TextField label="State" required={indian} {...field('state')} />
          <TextField label={indian ? 'PIN code' : 'Postal code'} required={indian} {...field('pinCode')} />
        </div>
      </Panel>

      <Panel title="Money">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Delivery charge (₹)"
            inputMode="decimal"
            value={charge}
            onChange={(event) => setCharge(event.target.value)}
            hint="0 for free. Leave empty if you do not know it yet."
          />
          <TextField label="Amount already received (₹)" inputMode="decimal" value={paid} onChange={(event) => setPaid(event.target.value)} hint="Leave empty if nothing is paid yet." />
          {paid.trim() && (
            <>
              <SelectField label="Paid by" value={method} onChange={(event) => setMethod(event.target.value as PaymentMethod)} options={METHODS} />
              <TextField label="Payment reference" value={reference} onChange={(event) => setReference(event.target.value)} maxLength={120} />
            </>
          )}
          <TextAreaField label="Note for yourself" value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} hint="Only admins see it." className="sm:col-span-2" />
        </div>
        <div className="mt-4 border-t border-border pt-3">
          <SummaryList
            items={[
              { label: 'Items', value: formatInr(subtotal) },
              { label: 'Delivery', value: chargePaise === null ? 'Not added yet' : formatInr(chargePaise) },
              { label: chargePaise === null ? 'Total before delivery' : 'Total', value: formatInr(total), strong: true },
              { label: 'Still to collect', value: formatInr(Math.max(total - (parseRupees(paid) ?? 0), 0)) },
            ]}
          />
        </div>
        {hasEmail && (
          <CheckboxField label="Email this order to the customer" checked={emailCustomer} onChange={(event) => setEmailCustomer(event.target.checked)} />
        )}
      </Panel>

      {problems.length > 0 && (
        <div role="alert" className="rounded-xl border border-danger/40 bg-danger/5 p-4 text-sm text-danger">
          {problems.map((item) => (
            <p key={item}>{item}</p>
          ))}
        </div>
      )}
      <div>
        <button type="submit" disabled={busy} className={buttonClass('primary', 'w-full sm:w-auto disabled:opacity-60')}>
          {busy ? 'Saving…' : 'Save order'}
        </button>
      </div>
    </form>
  );
}
