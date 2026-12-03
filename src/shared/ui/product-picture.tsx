'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { Thumb, type ThumbSize } from './thumb';

export interface Picture {
  url: string;
  /** True for a transparent cut-out, which is shown whole. */
  cutout: boolean;
}

/** Main pictures of the products, each found by product id, variant id or product name. */
export type Pictures = Record<string, Picture>;

const PicturesContext = createContext<Pictures>({});

export function ProductPictures({ pictures, children }: { pictures: Pictures; children: ReactNode }) {
  return <PicturesContext.Provider value={pictures}>{children}</PicturesContext.Provider>;
}

interface ProductPictureProps {
  /** The product's name, used for the initials when there is no picture. */
  name: string;
  /** Product or variant id. Without one, or if it is unknown, the name is looked up. */
  id?: string | null;
  size?: ThumbSize;
}

export function ProductPicture({ name, id, size }: ProductPictureProps) {
  const pictures = useContext(PicturesContext);
  const picture = (id ? pictures[id] : undefined) ?? pictures[name];
  return <Thumb name={name} size={size} picture={picture} />;
}
