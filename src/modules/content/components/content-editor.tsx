'use client';

import type { LandingSectionKey } from '@nat/contracts/content/landing';
import { Heading, Home, Image as ImageIcon, ListOrdered } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime, nowIso } from '@/shared/lib/format';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField, type Choice, TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StageCards } from '@/shared/ui/stage-cards';
import type { ContentDraft } from '../services/content.service';
import { OrderedPicker } from './ordered-picker';

const SECTION_NAMES: Record<LandingSectionKey, string> = {
  collections: 'Collections',
  featured: 'Featured pieces',
  customise: 'Customise your own',
  process: 'How it works',
  gallery: 'Customer creations',
  offers: 'Offers',
  bulk: 'Bulk orders',
  reviews: 'Reviews',
  contact: 'Contact',
};

type Tab = 'hero' | 'sections' | 'featured' | 'home';

interface ContentEditorProps {
  draft: ContentDraft;
  products: Choice[];
  collections: Choice[];
  offers: Choice[];
  reviews: Choice[];
}

export function ContentEditor({ draft: initial, products, collections, offers, reviews }: ContentEditorProps) {
  const [draft, setDraft] = useState(initial);
  const [tab, setTab] = useState<Tab>('hero');
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [flash, showFlash] = useFlash();

  const update = (patch: Partial<ContentDraft>) => {
    setDraft((value) => ({ ...value, ...patch }));
    setDirty(true);
  };

  const validate = () => {
    const problems: string[] = [];
    if (!draft.hero.tagline.trim()) problems.push('Hero: the tagline cannot be empty.');
    if (!draft.hero.ctaLabel.trim()) problems.push('Hero: the button needs a label.');
    draft.hero.highlights.forEach((value, index) => {
      if (!value.trim()) problems.push(`Hero: highlight ${index + 1} is empty.`);
    });
    (Object.keys(draft.headings) as LandingSectionKey[]).forEach((key) => {
      if (!draft.headings[key].title.trim()) problems.push(`${SECTION_NAMES[key]}: the title cannot be empty.`);
    });
    if (!draft.home.title.trim()) problems.push('Customer home: the title cannot be empty.');
    if (draft.homePromo.isActive) {
      if (!draft.homePromo.title.trim()) problems.push('Customer home banner: add a title or turn the banner off.');
      if (draft.homePromo.linkHref && !draft.homePromo.linkHref.startsWith('/'))
        problems.push('Customer home banner: the link must be a page on this site, starting with /.');
    }
    setErrors(problems);
    return problems.length === 0;
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Publishing stays in reach while editing further down. */}
      <div
        className={`z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-surface p-4 shadow-sm sm:sticky sm:top-3 ${
          dirty ? 'border-warning' : 'border-border'
        }`}
      >
        <p className="text-sm">
          {dirty ? (
            <strong className="text-warning">Unpublished changes</strong>
          ) : (
            <>Live since {draft.publishedAt ? formatDateTime(draft.publishedAt) : 'never'}</>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass('secondary')}
            disabled={!dirty}
            onClick={() => {
              setDraft(initial);
              setDirty(false);
              setErrors([]);
              showFlash('Changes discarded');
            }}
          >
            Discard changes
          </button>
          <ConfirmDialog
            trigger="Publish"
            triggerVariant="primary"
            disabled={!dirty}
            title="Publish these changes?"
            description="The landing page and customer home update for everyone within a minute."
            confirmLabel="Publish"
            onConfirm={() => {
              if (!validate()) return;
              setDraft((value) => ({ ...value, publishedAt: nowIso() }));
              setDirty(false);
              showFlash('Published');
            }}
          />
        </div>
      </div>
      <Flash message={flash} />
      {errors.length > 0 && (
        <ul role="alert" className="list-disc rounded-xl border border-danger/40 bg-danger/5 py-3 pl-8 pr-4 text-sm text-danger">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}

      <StageCards<Tab>
        label="Choose what to edit"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'hero', label: 'Landing hero', hint: 'Tagline, button and highlights', icon: ImageIcon },
          { value: 'sections', label: 'Section headings', hint: 'Titles down the landing page', icon: Heading },
          { value: 'featured', label: 'Landing picks', hint: 'Which items show, in order', icon: ListOrdered },
          { value: 'home', label: 'Customer home', hint: 'Welcome, banner and picks', icon: Home },
        ]}
      />

      {tab === 'hero' && (
        <Panel title="Landing hero" description="The artwork and logo are files. Send new artwork to the developer until uploads are connected.">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              label="Tagline"
              required
              value={draft.hero.tagline}
              onChange={(event) => update({ hero: { ...draft.hero, tagline: event.target.value } })}
              className="md:col-span-2"
            />
            <TextField
              label="Button label"
              required
              value={draft.hero.ctaLabel}
              hint="The button opens the collections section"
              onChange={(event) => update({ hero: { ...draft.hero, ctaLabel: event.target.value } })}
            />
            <div className="hidden md:block" />
            {draft.hero.highlights.map((value, index) => (
              <TextField
                key={index}
                label={`Highlight ${index + 1}`}
                required
                maxLength={28}
                value={value}
                onChange={(event) => {
                  const highlights = [...draft.hero.highlights] as typeof draft.hero.highlights;
                  highlights[index] = event.target.value;
                  update({ hero: { ...draft.hero, highlights } });
                }}
                hint={index === 2 ? 'Only Visakhapatnam and Anakapalli are confirmed, so avoid "worldwide".' : 'Up to 28 characters'}
              />
            ))}
          </div>
        </Panel>
      )}

      {tab === 'sections' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {(Object.keys(draft.headings) as LandingSectionKey[]).map((key) => {
            const heading = draft.headings[key];
            const set = (patch: Partial<typeof heading>) =>
              update({ headings: { ...draft.headings, [key]: { ...heading, ...patch } } });
            return (
              <Panel key={key} title={SECTION_NAMES[key]}>
                <div className="flex flex-col gap-3">
                  <TextField label="Small heading" value={heading.eyebrow} onChange={(event) => set({ eyebrow: event.target.value })} />
                  <TextField label="Title" required value={heading.title} onChange={(event) => set({ title: event.target.value })} />
                  <TextAreaField
                    label="Intro"
                    rows={2}
                    value={heading.intro ?? ''}
                    onChange={(event) => set({ intro: event.target.value || null })}
                  />
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      {tab === 'featured' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Featured pieces">
            <OrderedPicker
              label="Products"
              hint="Published products only. Four fit best."
              max={8}
              choices={products}
              value={draft.landingProductIds}
              onChange={(landingProductIds) => update({ landingProductIds })}
            />
          </Panel>
          <Panel title="Collections rail">
            <OrderedPicker
              label="Collections"
              choices={collections}
              value={draft.landingCollectionIds}
              onChange={(landingCollectionIds) => update({ landingCollectionIds })}
            />
          </Panel>
          <Panel title="Offers">
            <OrderedPicker
              label="Offers"
              hint="Only offers that are turned on. Set dates and codes in Offers."
              max={3}
              choices={offers}
              value={draft.landingOfferIds}
              onChange={(landingOfferIds) => update({ landingOfferIds })}
            />
          </Panel>
          <Panel title="Reviews">
            <OrderedPicker
              label="Reviews"
              hint="Only approved reviews can be picked."
              max={6}
              choices={reviews}
              value={draft.landingReviewIds}
              onChange={(landingReviewIds) => update({ landingReviewIds })}
            />
          </Panel>
        </div>
      )}

      {tab === 'home' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Welcome">
            <div className="flex flex-col gap-3">
              <TextField label="Small heading" value={draft.home.eyebrow} onChange={(e) => update({ home: { ...draft.home, eyebrow: e.target.value } })} />
              <TextField label="Title" required value={draft.home.title} onChange={(e) => update({ home: { ...draft.home, title: e.target.value } })} />
              <TextAreaField
                label="Text"
                rows={2}
                value={draft.home.subtitle}
                onChange={(e) => update({ home: { ...draft.home, subtitle: e.target.value } })}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label="Main button"
                  value={draft.home.primaryCtaLabel}
                  onChange={(e) => update({ home: { ...draft.home, primaryCtaLabel: e.target.value } })}
                />
                <TextField
                  label="Second button"
                  value={draft.home.secondaryCtaLabel}
                  onChange={(e) => update({ home: { ...draft.home, secondaryCtaLabel: e.target.value } })}
                />
              </div>
            </div>
          </Panel>
          <Panel title="Promotional banner">
            <div className="flex flex-col gap-3">
              <CheckboxField
                label="Show the banner"
                checked={draft.homePromo.isActive}
                onChange={(e) => update({ homePromo: { ...draft.homePromo, isActive: e.target.checked } })}
              />
              <TextField
                label="Title"
                required={draft.homePromo.isActive}
                value={draft.homePromo.title}
                onChange={(e) => update({ homePromo: { ...draft.homePromo, title: e.target.value } })}
              />
              <TextAreaField
                label="Text"
                rows={2}
                value={draft.homePromo.body}
                onChange={(e) => update({ homePromo: { ...draft.homePromo, body: e.target.value } })}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label="Link label"
                  value={draft.homePromo.linkLabel}
                  onChange={(e) => update({ homePromo: { ...draft.homePromo, linkLabel: e.target.value } })}
                />
                <TextField
                  label="Link to page"
                  placeholder="/collections/wedding"
                  value={draft.homePromo.linkHref}
                  onChange={(e) => update({ homePromo: { ...draft.homePromo, linkHref: e.target.value } })}
                />
              </div>
            </div>
          </Panel>
          <Panel title="Picked for you">
            <OrderedPicker
              label="Products"
              max={8}
              choices={products}
              value={draft.homeProductIds}
              onChange={(homeProductIds) => update({ homeProductIds })}
            />
          </Panel>
          <Panel title="Offers on the home page">
            <OrderedPicker label="Offers" max={3} choices={offers} value={draft.homeOfferIds} onChange={(homeOfferIds) => update({ homeOfferIds })} />
          </Panel>
        </div>
      )}
    </div>
  );
}
