'use client';

import type { LandingSectionKey } from '@nat/contracts/content/landing';
import { BookOpen, Heading, Home, Image as ImageIcon, ListOrdered, PencilRuler, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { problemsOf } from '@/shared/lib/admin-client';
import { formatDateTime } from '@/shared/lib/format';
import { buttonClass } from '@/shared/ui/button-styles';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Flash, useFlash } from '@/shared/ui/flash';
import { CheckboxField, type Choice, TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { StageCards } from '@/shared/ui/stage-cards';
import { publishContent } from '../services/publish.client';
import type { ContentDraft } from '../types/content-draft';
import { STORY_MIN_PICTURES } from '../types/landing-draft';
import { CustomiseEditor } from './customise-editor';
import { FeaturedEditor } from './featured-editor';
import { HeadingFields } from './heading-fields';
import { OrderedPicker } from './ordered-picker';
import { StoryEditor } from './story-editor';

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

type Tab = 'hero' | 'featured' | 'customise' | 'story' | 'sections' | 'picks' | 'home';

/** These sections have their own tab, so their headings are edited there. */
const OWN_TAB: LandingSectionKey[] = ['featured', 'customise'];

interface ContentEditorProps {
  draft: ContentDraft;
  products: Choice[];
  collections: Choice[];
  offers: Choice[];
  reviews: Choice[];
}

export function ContentEditor({ draft: initial, products, collections, offers, reviews }: ContentEditorProps) {
  /** What the website shows now, for undo and discard. */
  const [live, setLive] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [tab, setTab] = useState<Tab>('hero');
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [flash, showFlash] = useFlash();
  const [publishing, setPublishing] = useState(false);
  const router = useRouter();

  const publish = async () => {
    if (!validate()) return;
    setPublishing(true);
    try {
      const published = await publishContent(draft, live);
      setDraft(published);
      setLive(published);
      setDirty(false);
      showFlash('Published. The website shows the changes within a minute.');
      router.refresh();
    } catch (error) {
      setErrors(problemsOf(error));
    } finally {
      setPublishing(false);
    }
  };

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
    draft.landingProductIds.forEach((id) => {
      const photo = draft.productPhotos[id];
      if (photo && !photo.alt.trim()) {
        const product = products.find((item) => item.value === id)?.label ?? id;
        problems.push(`Featured pieces: describe the picture of ${product}.`);
      }
    });
    const { customise, story } = draft;
    if (!customise.ctaLabel.trim()) problems.push('Customise your own: the button needs a label.');
    if (!customise.pictures.tall.alt.trim()) problems.push('Customise your own: describe the tall picture.');
    if (!customise.pictures.round.alt.trim()) problems.push('Customise your own: describe the round picture.');
    customise.steps.forEach((step, index) => {
      if (!step.label.trim() || !step.title.trim() || !step.body.trim())
        problems.push(`Customise your own: step ${index + 1} needs a name, a title and an explanation.`);
    });
    if (story.headline.some((line) => !line.trim())) problems.push('About story: both heading lines are needed.');
    if (!story.text.trim()) problems.push('About story: write the story.');
    if (!story.portrait.alt.trim()) problems.push('About story: describe the main photo.');
    if (story.pictures.length < STORY_MIN_PICTURES)
      problems.push(`About story: use at least ${STORY_MIN_PICTURES} moving pictures.`);
    story.pictures.forEach((item, index) => {
      if (!item.picture.url) problems.push(`About story: picture ${index + 1} has no picture. Add one or remove it.`);
      if (!item.title.trim()) problems.push(`About story: picture ${index + 1} needs a title.`);
    });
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
            <>Live since {live.publishedAt ? formatDateTime(live.publishedAt) : 'never'}</>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass('secondary')}
            disabled={!dirty}
            onClick={() => {
              setDraft(live);
              setDirty(false);
              setErrors([]);
              showFlash('Changes discarded');
            }}
          >
            Discard changes
          </button>
          <ConfirmDialog
            trigger={publishing ? 'Publishing…' : 'Publish'}
            triggerVariant="primary"
            disabled={!dirty || publishing}
            title="Publish these changes?"
            description="They appear on the website and the customer home page."
            confirmLabel="Publish"
            onConfirm={() => void publish()}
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
          { value: 'featured', label: 'Featured pieces', hint: 'Pieces and their pictures', icon: Sparkles },
          { value: 'customise', label: 'Customise your own', hint: 'Pictures and steps', icon: PencilRuler },
          { value: 'story', label: 'About story', hint: 'Photos and story', icon: BookOpen },
          { value: 'sections', label: 'Other headings', hint: 'Titles down the landing page', icon: Heading },
          { value: 'picks', label: 'Other picks', hint: 'Collections, offers, reviews', icon: ListOrdered },
          { value: 'home', label: 'Customer home', hint: 'Welcome, banner and picks', icon: Home },
        ]}
      />

      {tab === 'hero' && (
        <Panel title="Landing hero" description="The artwork and logo are part of the website’s own files.">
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

      {tab === 'featured' && (
        <FeaturedEditor
          heading={draft.headings.featured}
          onHeading={(heading) => update({ headings: { ...draft.headings, featured: heading } })}
          products={products}
          selected={draft.landingProductIds}
          onSelected={(landingProductIds) => update({ landingProductIds })}
          photos={draft.productPhotos}
          originals={live.productPhotos}
          onPhoto={(id, picture) => {
            const productPhotos = { ...draft.productPhotos };
            if (picture) productPhotos[id] = picture;
            else delete productPhotos[id];
            update({ productPhotos });
          }}
        />
      )}

      {tab === 'customise' && (
        <CustomiseEditor
          heading={draft.headings.customise}
          onHeading={(heading) => update({ headings: { ...draft.headings, customise: heading } })}
          value={draft.customise}
          original={live.customise}
          onChange={(customise) => update({ customise })}
        />
      )}

      {tab === 'story' && <StoryEditor value={draft.story} original={live.story} onChange={(story) => update({ story })} />}

      {tab === 'sections' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {(Object.keys(draft.headings) as LandingSectionKey[])
            .filter((key) => !OWN_TAB.includes(key))
            .map((key) => (
              <Panel key={key} title={SECTION_NAMES[key]}>
                <HeadingFields
                  heading={draft.headings[key]}
                  onChange={(heading) => update({ headings: { ...draft.headings, [key]: heading } })}
                />
              </Panel>
            ))}
        </div>
      )}

      {tab === 'picks' && (
        <div className="grid items-start gap-4 lg:grid-cols-3">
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
              hint="Only approved reviews can be picked. With none picked, the latest approved ones show."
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
