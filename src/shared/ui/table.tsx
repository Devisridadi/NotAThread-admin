import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';

/** A table that scrolls sideways inside its card on small screens instead of widening the page. */
export function Table({ caption, children, minWidth = '40rem' }: { caption: string; children: ReactNode; minWidth?: string }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm" style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function Th({ className = '', ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={`border-b border-border bg-surface-muted/50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-text-muted ${className}`}
      {...props}
    />
  );
}

export function Td({ className = '', ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={`border-b border-border px-4 py-3 align-top ${className}`} {...props} />;
}
