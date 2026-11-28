'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="text-4xl text-brand">Something went wrong</h1>
      <p className="mt-3 text-text-muted">We could not load this page. Please try again.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 min-h-11 rounded-full bg-brand px-7 text-sm font-semibold text-brand-contrast hover:bg-brand-hover"
      >
        Try again
      </button>
    </main>
  );
}
