import type { ReactNode } from 'react';

interface PageProps {
  title: string;
  description?: string;
  /** Shown above the title, such as a back link. */
  back?: ReactNode;
  actions?: ReactNode;
  narrow?: boolean;
  children: ReactNode;
}

/** Width, spacing and heading for every admin screen. */
export function Page({ title, description, back, actions, narrow = false, children }: PageProps) {
  return (
    <div className={`mx-auto w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${narrow ? 'max-w-4xl' : 'max-w-[120rem]'}`}>
      <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {back && <div className="-ml-0.5 mb-1 text-sm">{back}</div>}
          <h1 className="text-3xl font-semibold text-brand sm:text-4xl">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-sm text-text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>
      <div className="mt-6 flex flex-col gap-6">{children}</div>
    </div>
  );
}
