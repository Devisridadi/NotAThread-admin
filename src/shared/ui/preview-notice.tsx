/** Shown on screens that use sample data, so nobody mistakes a change here for a saved one. */
export function PreviewNotice({ children }: { children?: string }) {
  return (
    <p className="rounded-xl border border-info/30 bg-info/5 px-4 py-2.5 text-sm text-info">
      <strong className="font-semibold">Preview with sample data.</strong>{' '}
      {children ?? 'Changes stay on this page and are lost when you leave it. Nothing is sent or saved yet.'}
    </p>
  );
}
