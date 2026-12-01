import { notFound } from 'next/navigation';

/** Any other address shows the "not found" screen inside the admin, with the menu. */
export default function MissingPage() {
  notFound();
}
