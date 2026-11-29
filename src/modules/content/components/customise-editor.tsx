import type { SectionHeading } from '@nat/contracts/content/landing';
import { TextAreaField, TextField } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import type { CustomiseDraft, CustomiseSlot, CustomiseStepDraft, PictureDraft } from '../types/landing-draft';
import { HeadingFields } from './heading-fields';
import { PictureField, type PictureFrame } from './picture-field';

const SLOTS: { slot: CustomiseSlot; label: string; frame: PictureFrame; describe: boolean }[] = [
  { slot: 'tall', label: 'Tall picture', frame: 'tall', describe: true },
  { slot: 'round', label: 'Round picture', frame: 'circle', describe: true },
  // Decoration only, so it has no description.
  { slot: 'floating', label: 'Floating piece', frame: 'floating', describe: false },
];

interface CustomiseEditorProps {
  heading: SectionHeading;
  onHeading: (heading: SectionHeading) => void;
  value: CustomiseDraft;
  original: CustomiseDraft;
  onChange: (value: CustomiseDraft) => void;
}

export function CustomiseEditor({ heading, onHeading, value, original, onChange }: CustomiseEditorProps) {
  const setPicture = (slot: CustomiseSlot, picture: PictureDraft | null) =>
    onChange({ ...value, pictures: { ...value.pictures, [slot]: picture ?? original.pictures[slot] } });
  const setStep = (index: number, patch: Partial<CustomiseStepDraft>) =>
    onChange({ ...value, steps: value.steps.map((step, i) => (i === index ? { ...step, ...patch } : step)) });

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Pictures" description="Three example pictures sit beside the steps.">
        <ul className="grid items-start gap-6 md:grid-cols-3">
          {SLOTS.map(({ slot, label, frame, describe }) => (
            <li key={slot}>
              <PictureField
                label={label}
                picture={value.pictures[slot]}
                original={original.pictures[slot]}
                onChange={(picture) => setPicture(slot, picture)}
                frame={frame}
                describe={describe}
              />
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Heading and button">
          <div className="flex flex-col gap-3">
            <HeadingFields heading={heading} onChange={onHeading} />
            <TextField
              label="Button label"
              required
              value={value.ctaLabel}
              hint="The button opens the custom order form"
              onChange={(event) => onChange({ ...value, ctaLabel: event.target.value })}
            />
          </div>
        </Panel>

        <Panel title="Steps" description="Open a step to change its words.">
          <ol className="flex flex-col gap-2">
            {value.steps.map((step, index) => (
              <li key={index} className="rounded-xl border border-border">
                <details>
                  <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-semibold text-brand">
                    Step {index + 1}: {step.label || 'No name'}
                  </summary>
                  <div className="flex flex-col gap-3 border-t border-border p-4">
                    <TextField
                      label="Short name"
                      required
                      maxLength={24}
                      value={step.label}
                      onChange={(event) => setStep(index, { label: event.target.value })}
                    />
                    <TextField label="Step title" required value={step.title} onChange={(event) => setStep(index, { title: event.target.value })} />
                    <TextAreaField
                      label="Explanation"
                      required
                      rows={2}
                      value={step.body}
                      onChange={(event) => setStep(index, { body: event.target.value })}
                    />
                    <TextField
                      label="Examples"
                      value={step.examples}
                      hint="Separate with commas"
                      onChange={(event) => setStep(index, { examples: event.target.value })}
                    />
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
