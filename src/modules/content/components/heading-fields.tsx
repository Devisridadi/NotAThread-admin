import type { SectionHeading } from '@nat/contracts/content/landing';
import { TextAreaField, TextField } from '@/shared/ui/form-field';

/** The words above a landing section. */
export function HeadingFields({ heading, onChange }: { heading: SectionHeading; onChange: (heading: SectionHeading) => void }) {
  const set = (patch: Partial<SectionHeading>) => onChange({ ...heading, ...patch });
  return (
    <div className="flex flex-col gap-3">
      <TextField label="Small heading" value={heading.eyebrow} onChange={(event) => set({ eyebrow: event.target.value })} />
      <TextField label="Title" required value={heading.title} onChange={(event) => set({ title: event.target.value })} />
      <TextAreaField label="Intro" rows={2} value={heading.intro ?? ''} onChange={(event) => set({ intro: event.target.value || null })} />
    </div>
  );
}
