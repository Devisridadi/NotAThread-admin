'use client';

import { SOCIAL_PLATFORM_KEYS, SOCIAL_PLATFORMS, type SocialLink, type SocialPlatform } from '@nat/contracts/content/landing';
import { Plus, Trash2 } from 'lucide-react';
import { buttonClass } from '@/shared/ui/button-styles';
import { SelectField, TextField } from '@/shared/ui/form-field';

interface SocialLinksFieldProps {
  links: SocialLink[];
  onChange: (links: SocialLink[]) => void;
  /** A problem for each row, by its position. */
  errors: Record<number, string>;
}

/** Extra social pages (YouTube, Facebook and others). Each site can be added once. */
export function SocialLinksField({ links, onChange, errors }: SocialLinksFieldProps) {
  const unused = SOCIAL_PLATFORM_KEYS.filter((key) => !links.some((link) => link.platform === key));
  const edit = (index: number, change: Partial<SocialLink>) => onChange(links.map((link, at) => (at === index ? { ...link, ...change } : link)));

  return (
    <fieldset className="flex flex-col gap-3 md:col-span-2">
      <legend className="mb-1 text-sm font-semibold">
        Other social pages <span className="font-normal text-text-muted">(optional)</span>
      </legend>
      {links.length === 0 && <p className="text-sm text-text-muted">None added. Add YouTube, Facebook or another page you have.</p>}
      {links.map((link, index) => {
        const { label, hosts } = SOCIAL_PLATFORMS[link.platform];
        return (
          <div key={link.platform} className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-[12rem_minmax(0,1fr)_auto] sm:items-start">
            <SelectField
              label={`Site ${index + 1}`}
              value={link.platform}
              onChange={(event) => edit(index, { platform: event.target.value as SocialPlatform })}
              options={[link.platform, ...unused].map((key) => ({ value: key, label: SOCIAL_PLATFORMS[key].label }))}
            />
            <TextField
              label={`${label} link`}
              required
              type="url"
              value={link.url}
              placeholder={`https://${hosts[0]}/…`}
              onChange={(event) => edit(index, { url: event.target.value })}
              error={errors[index]}
            />
            <button type="button" onClick={() => onChange(links.filter((_link, at) => at !== index))} className={buttonClass('quiet', 'sm:mt-6')}>
              <Trash2 aria-hidden className="size-4" />
              <span className="sm:sr-only">Remove {label}</span>
            </button>
          </div>
        );
      })}
      {unused.length > 0 && (
        <div>
          <button type="button" onClick={() => onChange([...links, { platform: unused[0]!, url: '' }])} className={buttonClass('secondary')}>
            <Plus aria-hidden className="size-4" />
            Add a social page
          </button>
        </div>
      )}
    </fieldset>
  );
}
