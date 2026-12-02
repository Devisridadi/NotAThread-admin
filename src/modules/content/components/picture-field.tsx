'use client';

import { RotateCcw, Upload } from 'lucide-react';
import { useId, useState } from 'react';
import { buttonClass } from '@/shared/ui/button-styles';
import { TextField } from '@/shared/ui/form-field';
import type { PictureDraft } from '../types/landing-draft';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

/** The shapes the website cuts pictures to. `ratio` is width divided by height; null keeps any shape. */
const FRAMES = {
  large: { box: 'aspect-[4/3]', ratio: 4 / 3, advice: 'A wide picture (about 4:3), 1600 pixels wide or more.', minWidth: 1200 },
  landscape: { box: 'aspect-[3/2]', ratio: 3 / 2, advice: 'A landscape photo (about 3:2), 900 pixels wide or more.', minWidth: 700 },
  portrait: { box: 'aspect-[4/5]', ratio: 4 / 5, advice: 'An upright photo (about 4:5), 600 pixels wide or more.', minWidth: 480 },
  tall: { box: 'aspect-[3/4]', ratio: 3 / 4, advice: 'An upright picture (about 3:4), 900 pixels wide or more.', minWidth: 700 },
  circle: { box: 'aspect-square rounded-full', ratio: 1, advice: 'A square picture with the subject in the middle.', minWidth: 700 },
  square: { box: 'aspect-square', ratio: 1, advice: 'A square picture with the subject in the middle.', minWidth: 500 },
  arch: { box: 'aspect-square rounded-b-md rounded-t-full', ratio: 1, advice: 'A square picture; the top is rounded.', minWidth: 500 },
  floating: { box: 'aspect-square', ratio: null, advice: 'A PNG or WebP of one piece with a see-through background.', minWidth: 500 },
} as const;

export type PictureFrame = keyof typeof FRAMES;

function measure(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = reject;
    image.src = url;
  });
}

interface PictureFieldProps {
  /** Names the picture, such as "Main photo". Buttons use it too, so keep it unique on the screen. */
  label: string;
  picture: PictureDraft | null;
  /** The picture on the website now, for undoing a change. */
  original: PictureDraft | null;
  onChange: (picture: PictureDraft | null) => void;
  frame: PictureFrame;
  /** Shows the description box. Leave it out for decoration or when a title already describes it. */
  describe?: boolean;
}

/** One picture on the website: how it looks in its shape, with replace and undo. */
export function PictureField({ label, picture, original, onChange, frame, describe = false }: PictureFieldProps) {
  const { box, ratio, advice, minWidth } = FRAMES[frame];
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const hintId = useId();
  const changed = picture?.url !== original?.url;

  const choose = async (file: File) => {
    setError(null);
    setWarning(null);
    if (!TYPES.includes(file.type)) return setError('Choose a JPG, PNG or WebP picture.');
    if (file.size > MAX_BYTES) return setError('That picture is over 5 MB. Choose a smaller one.');
    const url = URL.createObjectURL(file);
    let size: { width: number; height: number };
    try {
      size = await measure(url);
    } catch {
      URL.revokeObjectURL(url);
      return setError('That file could not be opened as a picture.');
    }
    const notes: string[] = [];
    if (ratio && Math.abs(size.width / size.height / ratio - 1) > 0.2) notes.push('Its shape differs, so edges will be cut off.');
    if (size.width < minWidth) notes.push(`It is only ${size.width} pixels wide and may look blurry.`);
    if (frame === 'floating' && file.type === 'image/jpeg') notes.push('A JPG has a solid background, so it will show as a box.');
    setWarning(notes.join(' ') || null);
    onChange({
      url,
      file,
      fileName: file.name,
      alt: picture?.alt ?? '',
      // A JPG always has a background, so it fills its shape.
      cutout: file.type !== 'image/jpeg' && (original?.cutout ?? false),
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-sm font-semibold">
        {label}
        {changed && <span className="ml-2 font-semibold text-warning">Changed</span>}
      </p>
      {/* The website is dark behind its pictures, so the preview is too. */}
      <div className="rounded-2xl bg-night p-3">
        <div className={`relative mx-auto w-full max-w-sm overflow-hidden ${box}`}>
          {picture ? (
            // A preview that may be a file on this computer, so next/image is not used.
            <img src={picture.url} alt="" className={`absolute inset-0 size-full ${picture.cutout ? 'object-contain' : 'object-cover'}`} />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center rounded-[inherit] border border-dashed border-lavender/60 p-3 text-center text-sm text-lavender">
              No picture yet
            </span>
          )}
        </div>
      </div>
      <p id={hintId} className="text-xs text-text-muted">
        {picture?.fileName ? `Chosen: ${picture.fileName}` : advice}
      </p>
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      {warning && (
        <p role="status" className="text-sm font-semibold text-warning">
          {warning}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <label
          className={buttonClass(
            'secondary',
            'cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus-ring',
          )}
        >
          <Upload aria-hidden className="size-4" />
          {picture ? 'Replace picture' : 'Add picture'}
          <span className="sr-only">: {label}</span>
          <input
            type="file"
            accept={TYPES.join(',')}
            aria-describedby={hintId}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              // Lets the same file be chosen again after an undo.
              event.target.value = '';
              if (file) void choose(file);
            }}
          />
        </label>
        {changed && (
          <button
            type="button"
            className={buttonClass('quiet')}
            onClick={() => {
              setError(null);
              setWarning(null);
              onChange(original);
            }}
          >
            <RotateCcw aria-hidden className="size-4" />
            Undo<span className="sr-only"> change to {label}</span>
          </button>
        )}
      </div>
      {describe && picture && (
        <TextField
          label={`Description: ${label}`}
          required
          value={picture.alt}
          onChange={(event) => onChange({ ...picture, alt: event.target.value })}
          hint="Say what the picture shows, for people who cannot see it"
        />
      )}
    </div>
  );
}
