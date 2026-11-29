'use client';

import { Bell, Boxes, MapPin, Phone } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { previewSubmit, text } from '@/shared/lib/preview-submit';
import { buttonClass } from '@/shared/ui/button-styles';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { SummaryCard, SummaryCards } from '@/shared/ui/summary-cards';
import type { StoreSettings } from '../services/content.service';

type Errors = Partial<Record<'whatsapp' | 'phone' | 'email' | 'instagram' | 'notify' | 'lowStock', string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Accepts 10 digits, with or without +91, and returns +91XXXXXXXXXX. */
function toE164(value: string): string | null | 'invalid' {
  const digits = value.replace(/[\s-]/g, '');
  if (!digits) return null;
  const match = /^(?:\+91|91|0)?([6-9]\d{9})$/.exec(digits);
  return match ? `+91${match[1]}` : 'invalid';
}

const local = (e164: string | null) => (e164 ? e164.replace(/^\+91/, '') : '');

interface SettingsFormProps {
  settings: StoreSettings;
  /** The admin account panel, composed by the page from the identity module. */
  account: ReactNode;
}

export function SettingsForm({ settings: initial, account }: SettingsFormProps) {
  const [settings, setSettings] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [flash, showFlash] = useFlash();

  const channels = [settings.whatsappE164, settings.phoneE164, settings.email, settings.instagramUrl].filter(Boolean).length;
  const alerts = Object.values(settings.alerts).filter(Boolean).length;

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards>
        <SummaryCard
          icon={Phone}
          label="Contact channels set"
          value={`${channels} of 4`}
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
      {...previewSubmit((data) => {
        const problems: Errors = {};
        const whatsapp = toE164(text(data, 'whatsapp'));
        const phone = toE164(text(data, 'phone'));
        const email = text(data, 'email');
        const notify = text(data, 'notify');
        const instagram = text(data, 'instagram');
        const lowStock = Number(text(data, 'lowStock'));
        if (whatsapp === 'invalid') problems.whatsapp = 'Enter a 10-digit Indian mobile number.';
        if (phone === 'invalid') problems.phone = 'Enter a 10-digit Indian mobile number.';
        if (email && !EMAIL.test(email)) problems.email = 'Enter a valid email address.';
        if (notify && !EMAIL.test(notify)) problems.notify = 'Enter a valid email address.';
        if (instagram && !/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]+\/?$/.test(instagram))
          problems.instagram = 'Use the full profile link, such as https://www.instagram.com/yourname';
        if (!Number.isInteger(lowStock) || lowStock < 0) problems.lowStock = 'Use a whole number, 0 or more.';
        setErrors(problems);
        if (Object.keys(problems).length > 0) return;
        setSettings({
          ...settings,
          whatsappE164: whatsapp === 'invalid' ? null : whatsapp,
          phoneE164: phone === 'invalid' ? null : phone,
          email: email || null,
          instagramUrl: instagram || null,
          adminNotifyEmail: notify || null,
          alerts: {
            newOrder: data.get('alertOrder') === 'on',
            newRequest: data.get('alertRequest') === 'on',
            contactForm: data.get('alertContact') === 'on',
            lowStock: data.get('alertStock') === 'on',
          },
          showStockNumbers: data.get('showStock') === 'on',
          lowStockDefault: lowStock,
        });
        showFlash('Settings saved. The site shows the new contact details within a minute.');
      })}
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
        </div>
        <p className="mt-4 text-sm text-text-muted">
          Service areas shown to customers: {settings.serviceAreas.join(' and ')}. Change PIN codes in Delivery.
        </p>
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
        <button type="submit" className={buttonClass('primary')}>
          Save settings
        </button>
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="text-sm font-semibold text-danger">
            Check the boxes marked above.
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
