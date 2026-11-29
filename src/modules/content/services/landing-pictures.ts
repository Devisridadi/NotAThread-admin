import type { CustomiseDraft, PictureDraft, StoryDraft } from '../types/landing-draft';

/*
 * SAMPLE DATA: copies of what the website shows today (web landing-sections and catalog.service), with
 * the pictures copied to public/images/site. Nothing here is read by the website.
 */

const picture = (path: string, alt: string, cutout = false): PictureDraft => ({
  url: `/images/site/${path}`,
  alt,
  cutout,
});

const piece = (name: string, alt: string) => picture(`collections/${name}.webp`, alt, true);

const story = (name: string, title: string) => ({
  id: name,
  title,
  picture: picture(`story/${name}.webp`, title),
});

/** The main photo of each product, by product id. The featured section shows these. */
export const PRODUCT_PHOTOS: Record<string, PictureDraft> = {
  'prd-biscuit-rug': piece('rug-biscuit', 'Biscuit Rug'),
  'prd-couple-monogram-wedding-piece': piece('wedding-monogram', 'Couple Monogram Piece'),
  'prd-golden-soul-pet-portrait': picture('photos/pet-portrait.jpg', 'Golden Soul Pet Portrait'),
  'prd-panda-spectacle-holder': piece('mini-panda-holder', 'Panda Spectacle Holder'),
  'prd-framed-jersey-tribute': piece('frame-jersey-seven', 'Framed Jersey Tribute'),
  'prd-bow-mirror-frame': piece('frame-bow-mirror', 'Bow Mirror Frame'),
  'prd-game-controller-mats': piece('mini-game-pads', 'Game Controller Mats'),
  'prd-web-hero-round-rug': piece('rug-web-hero', 'Web Hero Round Rug'),
};

export const CUSTOMISE: CustomiseDraft = {
  pictures: {
    tall: piece('frame-jersey-seven', 'Example of a framed tufted jersey'),
    round: picture('photos/detail-pet.jpg', 'Example of a tufted pet portrait'),
    floating: piece('rug-web-hero', ''),
  },
  steps: [
    {
      label: 'Choose a product',
      title: 'What shall we make?',
      body: 'Start with the kind of piece you have in mind.',
      examples: 'Wedding piece, Custom frame, Pet portrait, Mini craft, Custom rug',
    },
    {
      label: 'Share a reference',
      title: 'Share a reference picture',
      body: 'A photograph or sketch shows us the face, shape or mood you want.',
      examples: 'Your pet, A couple, Your room, A sketch',
    },
    {
      label: 'Pick your options',
      title: 'Size, colours and design',
      body: 'Tell us how large it should be, which colours you like and the style you prefer.',
      examples: 'Size, Yarn colours, Shape, Names and dates',
    },
    {
      label: 'Describe it',
      title: 'Tell us about it',
      body: 'Add anything we should know: who it is for, where it will go and when you need it.',
      examples: 'The occasion, The room, The date',
    },
    {
      label: 'Request a quote',
      title: 'Ask for your quotation',
      body: 'We review your request and send a price to your account. You choose whether to accept it.',
      examples: 'Review, Quotation, Your decision',
    },
  ],
  ctaLabel: 'Start your custom order',
};

export const STORY: StoryDraft = {
  label: 'Behind the threads',
  headline: ['Every thread', 'has a story'],
  text: [
    'Not a Thread began with a simple belief: the objects inside our homes should carry warmth, memory and human touch.',
    'We turn ordinary yarn into handmade art: wedding keepsakes, custom frames, soulful pet portraits, mini crafts and expressive tufted rugs.',
  ].join('\n\n'),
  portrait: picture('story/portrait.webp', 'Hands guiding a tufting gun through stretched cloth'),
  pictures: [
    story('studio-craft', 'Tufting'),
    story('detail-yarn', 'Yarn'),
    story('detail-rug', 'Carving'),
    story('detail-wedding', 'Finishing'),
    story('wedding-rug', 'Wedding keepsakes'),
    story('pet-portrait', 'Pet portraits'),
    story('hero-rug', 'Rugs'),
    story('custom-portrait', 'Portraits'),
    story('detail-pet', 'Details'),
  ],
};
