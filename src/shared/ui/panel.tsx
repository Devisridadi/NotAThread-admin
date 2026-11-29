import type { ReactNode } from 'react';

interface PanelProps {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  /** Removes the inner padding, for tables that run edge to edge. */
  flush?: boolean;
  className?: string;
}

/** A white card with an optional heading. */
export function Panel({ title, description, actions, children, flush = false, className = '' }: PanelProps) {
  return (
    <section className={`min-w-0 rounded-2xl border border-border bg-surface ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            {title && <h2 className="font-sans text-base font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-text-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={flush ? '' : 'p-5'}>{children}</div>
    </section>
  );
}
