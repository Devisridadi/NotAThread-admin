import Link from 'next/link';
import { routes } from '@/shared/lib/routes';

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="text-4xl text-brand">Page not found</h1>
      <Link href={routes.dashboard()} className="mt-6 inline-flex min-h-11 items-center underline">
        Back to dashboard
      </Link>
    </main>
  );
}
