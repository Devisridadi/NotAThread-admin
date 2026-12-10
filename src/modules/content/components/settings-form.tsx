'use client';

import { settingsSchema, type StoreSettings } from '@nat/contracts/content/site';
import { shopPaths } from '@nat/contracts/paths';
import { Bell, Boxes, MapPin, Phone } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { adminRequest, problemsOf } from '@/shared/lib/admin-client';
import { text } from '@/shared/lib/form-text';
import { buttonClass } from '@/shared/ui/button-styles';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField, TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';
import { SocialLinksField } from './social-links-field';

type Errors = Partial<Record<'payment' | 'whatsapp' | 'phone' | 'email' | 'instagram' | 'notify' | 'lowStock', string>>;

const local = (e164: string | null) => (e164 ? e164.replace(/^\+91/, '') : '');

interface SettingsFormProps {
  settings: StoreSettings;
  /** The admin account panel, composed by the page from the identity module. */
  account: ReactNode;
}

export function SettingsForm({ settings: initial, account }: SettingsFormProps) {
  const [settings, setSettings] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [socialLinks, setSocialLinks] = useState(initial.socialLinks ?? []);
  const [socialErrors, setSocialErrors] = useState<Record<number, string>>({});
  const [flash, showFlash] = useFlash();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const save = async (data: FormData) => {
    const body = {
      whatsappE164: text(data, 'whatsapp'),
      phoneE164: text(data, 'phone'),
      email: text(data, 'email'),
      instagramUrl: text(data, 'instagram'),
      socialLinks,
      adminNotifyEmail: text(data, 'notify'),
      paymentInstructions: text(data, 'paymentInstructions'),
      alerts: {
        newOrder: data.get('alertOrder') === 'on',
        newRequest: data.get('alertRequest') === 'on',
        contactForm: data.get('alertContact') === 'on',
        lowStock: data.get('alertStock') === 'on',
      },
      showStockNumbers: data.get('showStock') === 'on',
      lowStockDefault: text(data, 'lowStock') === '' ? Number.NaN : Number(text(data, 'lowStock')),
    };
    const checked = settingsSchema.safeParse(body);
    if (!checked.success) {
      const names: Record<string, keyof Errors> = { whatsappE164: 'whatsapp', phoneE164: 'phone', email: 'email', instagramUrl: 'instagram', adminNotifyEmail: 'notify', paymentInstructions: 'payment', lowStockDefault: 'lowStock' };
      const found: Errors = {};
      const social: Record<number, string> = {};
      for (const issue of checked.error.issues) {
        if (issue.path[0] === 'socialLinks') {
          const index = typeof issue.path[1] === 'number' ? issue.path[1] : socialLinks.length - 1;
          social[index] ??= issue.message;
          continue;
        }
        const name = names[String(issue.path[0])];
        if (name) found[name] ??= issue.message;
      }
      setErrors(found);
      setSocialErrors(social);
      return;
    }
    setErrors({});
    setSocialErrors({});
    setProblem(null);
    setBusy(true);
    try {
      const next = await adminRequest<StoreSettings>(shopPaths.admin.siteSettings, { method: 'PUT', body });
      setSettings(next);
      setSocialLinks(next.socialLinks ?? []);
      showFlash('Settings saved. The site shows the new contact details within a minute.');
      router.refresh();
    } catch (error) {
      setProblem(problemsOf(error).join(' '));
    } finally {
      setBusy(false);
    }
  };

  const channels = [settings.whatsappE164, settings.phoneE164, settings.email, settings.instagramUrl].filter(Boolean).length + (settings.socialLinks?.length ?? 0);
  const alerts = Object.values(settings.alerts).filter(Boolean).length;

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards>
        <SummaryCard
          icon={Phone}
          label="Contact channels set"
          value={channels}
          note={channels === 0 ? <span className="font-semibold text-warning">Customers cannot reach you yet</span> : 'Shown on the site'}
        />
        <SummaryCard icon={Bell} label="Email alerts on" value={`${alerts} of 4`} note={settings.adminNotifyEmail ?? 'Address not set here'} />
        <SummaryCard icon={MapPin} label="Service areas" value={settings.serviceAreas.length} note={settings.serviceAreas.join(' and ')} />
        <SummaryCard
          icon={Boxes}
          label="Stock numbers"
          value={settings.showStockNumbers ? 'Shown' : 'Hidden'}
          note={`Low-stock warning at ${settings.lowStockDefault}`}
        />
      </SummaryCards>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <form
      method="post"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void save(new FormData(event.currentTarget));
      }}
      noValidate
      className="flex min-w-0 flex-col gap-6"
    >
      <Panel
        title="Contact details on the site"
        description="Shown in the footer, contact page and order emails. Leave a box empty to hide that channel."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            label="WhatsApp number"
            name="whatsapp"
            inputMode="tel"
            autoComplete="off"
            defaultValue={local(settings.whatsappE164)}
            placeholder="10-digit mobile"
            error={errors.whatsapp}
            hint={settings.whatsappE164 ? undefined : 'Not set yet'}
          />
          <TextField
            label="Phone number"
            name="phone"
            inputMode="tel"
            autoComplete="off"
            defaultValue={local(settings.phoneE164)}
            placeholder="10-digit mobile"
            error={errors.phone}
            hint={settings.phoneE164 ? undefined : 'Not set yet'}
          />
          <TextField
            label="Email address"
            name="email"
            type="email"
            autoComplete="off"
            defaultValue={settings.email ?? ''}
            error={errors.email}
            hint={settings.email ? undefined : 'Not set yet'}
          />
          <TextField
            label="Instagram profile"
            name="instagram"
            type="url"
            defaultValue={settings.instagramUrl ?? ''}
            error={errors.instagram}
            placeholder="https://www.instagram.com/…"
          />
          <SocialLinksField links={socialLinks} onChange={setSocialLinks} errors={socialErrors} />
        </div>
        <p className="mt-4 text-sm text-text-muted">
          Service areas shown to customers: {settings.serviceAreas.join(' and ')}. Change PIN codes in Delivery.
        </p>
      </Panel>

      <Panel title="How customers pay you" description="Shown on an order only while money is due, and only to that customer.">
        <TextAreaField
          label="Payment instructions"
          name="paymentInstructions"
          rows={6}
          maxLength={2000}
          defaultValue={settings.paymentInstructions}
          error={errors.payment}
          hint="For example your UPI ID, bank account with SWIFT code for other countries, or PayPal. While this is empty, customers are asked to contact you."
        />
      </Panel>

      <Panel title="Emails to you" description="Sent by the server when something needs your attention.">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            label="Send alerts to"
            name="notify"
            type="email"
            defaultValue={settings.adminNotifyEmail ?? ''}
            error={errors.notify}
            hint="Until this is set, the server uses ADMIN_NOTIFY_EMAIL"
            className="md:col-span-2"
          />
          <CheckboxField label="New order placed" name="alertOrder" defaultChecked={settings.alerts.newOrder} />
          <CheckboxField label="New custom or bulk request" name="alertRequest" defaultChecked={settings.alerts.newRequest} />
          <CheckboxField label="Contact form message" name="alertContact" defaultChecked={settings.alerts.contactForm} />
          <CheckboxField label="Stock running low" name="alertStock" defaultChecked={settings.alerts.lowStock} />
        </div>
      </Panel>

      <Panel title="Shop">
        <div className="grid gap-4 md:grid-cols-2">
          <CheckboxField
            label="Show stock numbers to customers"
            name="showStock"
            defaultChecked={settings.showStockNumbers}
            hint={'Off: customers see only "In stock" or "Out of stock".'}
          />
          <TextField
            label="Low-stock warning at"
            name="lowStock"
            required
            inputMode="numeric"
            defaultValue={String(settings.lowStockDefault)}
            error={errors.lowStock}
            hint="Default for new products"
          />
        </div>
      </Panel>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className={buttonClass('primary')}>
          Save settings
        </button>
        {Object.keys(errors).length + Object.keys(socialErrors).length > 0 && (
          <p role="alert" className="text-sm font-semibold text-danger">
            Check the boxes marked above.
          </p>
        )}
        {problem && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {problem}
          </p>
        )}
        <Flash message={flash} />
      </div>
    </form>
        {account}
      </div>
    </div>
  );
}
