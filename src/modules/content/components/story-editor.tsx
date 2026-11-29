import { ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react';
import { buttonClass } from '@/shared/ui/button-styles';
import { TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import { STORY_MAX_PICTURES, STORY_MIN_PICTURES, type StoryDraft, type StoryPicture } from '../types/landing-draft';
import { PictureField } from './picture-field';

const ICON_BUTTON =
  'inline-flex size-11 items-center justify-center rounded-full border border-border text-brand hover:bg-surface-muted disabled:opacity-40';

/** An empty place waiting for its picture. */
const isEmpty = (item: StoryPicture) => item.picture.url === '';

interface StoryEditorProps {
  value: StoryDraft;
  original: StoryDraft;
  onChange: (value: StoryDraft) => void;
}

export function StoryEditor({ value, original, onChange }: StoryEditorProps) {
  const set = (patch: Partial<StoryDraft>) => onChange({ ...value, ...patch });
  const setPicture = (id: string, patch: Partial<StoryPicture>) =>
    set({ pictures: value.pictures.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  const move = (index: number, offset: -1 | 1) => {
    const pictures = [...value.pictures];
    const [item] = pictures.splice(index, 1);
    if (item) pictures.splice(index + offset, 0, item);
    set({ pictures });
  };

  const count = value.pictures.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Main photo" description="Sits beside the heading when the section opens.">
          <PictureField
            label="Main photo"
            picture={value.portrait}
            original={original.portrait}
            onChange={(picture) => set({ portrait: picture ?? original.portrait })}
            frame="portrait"
            describe
          />
        </Panel>
        <Panel title="Words">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Heading, first line"
              required
              maxLength={20}
              value={value.headline[0]}
              onChange={(event) => set({ headline: [event.target.value, value.headline[1]] })}
              hint="Up to 20 characters"
            />
            <TextField
              label="Heading, second line"
              required
              maxLength={20}
              value={value.headline[1]}
              onChange={(event) => set({ headline: [value.headline[0], event.target.value] })}
              hint="Up to 20 characters"
            />
            <TextField label="Small label" value={value.label} onChange={(event) => set({ label: event.target.value })} className="sm:col-span-2" />
            <TextAreaField
              label="Story"
              required
              rows={6}
              value={value.text}
              onChange={(event) => set({ text: event.target.value })}
              hint="Leave an empty line between paragraphs"
              className="sm:col-span-2"
            />
          </div>
        </Panel>
      </div>

      <Panel
        title={`Moving pictures (${count})`}
        description={`They spin past as the visitor scrolls. The first ${STORY_MIN_PICTURES} then settle into a grid with their titles. Use ${STORY_MIN_PICTURES} to ${STORY_MAX_PICTURES}.`}
        actions={
          <button
            type="button"
            className={buttonClass('secondary')}
            disabled={count >= STORY_MAX_PICTURES}
            onClick={() =>
              set({
                pictures: [
                  ...value.pictures,
                  { id: `new-${Date.now()}`, title: '', picture: { url: '', alt: '', cutout: false } },
                ],
              })
            }
          >
            <Plus aria-hidden className="size-4" />
            Add a picture
          </button>
        }
      >
        <ol className="grid items-start gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {value.pictures.map((item, index) => {
            const name = `Picture ${index + 1}`;
            const live = original.pictures.find((entry) => entry.id === item.id)?.picture ?? null;
            return (
              <li key={item.id} className="flex flex-col gap-3 rounded-2xl border border-border p-3">
                <PictureField
                  label={name}
                  picture={isEmpty(item) ? null : item.picture}
                  original={live}
                  onChange={(picture) => setPicture(item.id, { picture: picture ?? { url: '', alt: '', cutout: false } })}
                  frame="landscape"
                />
                <p className="text-xs font-semibold text-text-muted">
                  {index < STORY_MIN_PICTURES ? 'Shown in the closing grid' : 'Only in the moving ribbon'}
                </p>
                <TextField
                  label={`Title of picture ${index + 1}`}
                  required
                  maxLength={24}
                  value={item.title}
                  onChange={(event) => setPicture(item.id, { title: event.target.value })}
                />
                <div className="flex items-center gap-2">
                  <button type="button" className={ICON_BUTTON} disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${name} earlier`}>
                    <ArrowLeft aria-hidden className="size-4" />
                  </button>
                  <button
                    type="button"
                    className={ICON_BUTTON}
                    disabled={index === count - 1}
                    onClick={() => move(index, 1)}
                    aria-label={`Move ${name} later`}
                  >
                    <ArrowRight aria-hidden className="size-4" />
                  </button>
                  <button
                    type="button"
                    className={buttonClass('quiet', 'ml-auto text-danger')}
                    disabled={count <= STORY_MIN_PICTURES}
                    onClick={() => set({ pictures: value.pictures.filter((entry) => entry.id !== item.id) })}
                  >
                    <Trash2 aria-hidden className="size-4" />
                    Remove<span className="sr-only"> {name}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </Panel>
    </div>
  );
}
