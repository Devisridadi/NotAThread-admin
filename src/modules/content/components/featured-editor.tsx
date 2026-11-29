import type { SectionHeading } from '@nat/contracts/content/landing';
import type { Choice } from '@/shared/ui/form-field';
import { Panel } from '@/shared/ui/panel';
import type { PictureDraft } from '../types/landing-draft';
import { HeadingFields } from './heading-fields';
import { OrderedPicker } from './ordered-picker';
import { PictureField, type PictureFrame } from './picture-field';

/** The shapes the small pictures take in turn on the website. */
const SMALL: { frame: PictureFrame; name: string }[] = [
  { frame: 'arch', name: 'arch' },
  { frame: 'circle', name: 'circle' },
  { frame: 'square', name: 'square' },
];

const slot = (index: number) => {
  if (index === 0) return { frame: 'large' as const, name: 'large picture' };
  const small = SMALL[(index - 1) % SMALL.length]!;
  return { frame: small.frame, name: `small ${small.name}` };
};

interface FeaturedEditorProps {
  heading: SectionHeading;
  onHeading: (heading: SectionHeading) => void;
  products: Choice[];
  selected: string[];
  onSelected: (ids: string[]) => void;
  photos: Record<string, PictureDraft>;
  originals: Record<string, PictureDraft>;
  /** Null removes the product's new picture when it had none before. */
  onPhoto: (productId: string, picture: PictureDraft | null) => void;
}

export function FeaturedEditor({
  heading,
  onHeading,
  products,
  selected,
  onSelected,
  photos,
  originals,
  onPhoto,
}: FeaturedEditorProps) {
  const name = (id: string) => products.find((item) => item.value === id)?.label ?? 'Product no longer available';

  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Heading">
          <HeadingFields heading={heading} onChange={onHeading} />
        </Panel>
        <Panel title="Which pieces show">
          <OrderedPicker
            label="Products"
            hint="The first one gets the large picture. Four fit best."
            max={8}
            choices={products}
            value={selected}
            onChange={onSelected}
          />
        </Panel>
      </div>
      <Panel
        title="Pictures"
        description="These are the main photos of the products, so a new one also shows in the shop. The shape follows the position in the list."
      >
        {selected.length === 0 ? (
          <p className="text-sm text-text-muted">Choose a product to see its picture.</p>
        ) : (
          <ul className="grid items-start gap-6 sm:grid-cols-2 2xl:grid-cols-4">
            {selected.map((id, index) => {
              const { frame, name: shape } = slot(index);
              return (
                <li key={id}>
                  <PictureField
                    label={`${index + 1}. ${name(id)} (${shape})`}
                    picture={photos[id] ?? null}
                    original={originals[id] ?? null}
                    onChange={(picture) => onPhoto(id, picture)}
                    frame={frame}
                    describe
                  />
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
