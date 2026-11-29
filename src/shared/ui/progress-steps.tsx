import { Check, XCircle } from 'lucide-react';

interface ProgressStepsProps {
  label: string;
  steps: string[];
  /** Position of the step happening now, counted from 0. */
  current: number;
  /** Every step is done. */
  complete?: boolean;
}

/** Where something is on its path: a row of numbered steps, or a short bar on phones. */
export function ProgressSteps({ label, steps, current, complete = false }: ProgressStepsProps) {
  const next = steps[current + 1];
  return (
    <>
      {/* Phones: a short summary, since the steps do not fit side by side. */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:hidden">
        <p className="text-sm">
          <span className="font-semibold">
            Step {Math.min(current + 1, steps.length)} of {steps.length}: {steps[current]}
          </span>
          {!complete && next && <span className="text-text-muted"> · then {next.toLowerCase()}</span>}
        </p>
        <div aria-hidden className="mt-2 flex gap-1">
          {steps.map((step, index) => (
            <span key={step} className={`h-1.5 flex-1 rounded-full ${index <= current ? 'bg-chart' : 'bg-border'}`} />
          ))}
        </div>
      </div>
      <ol aria-label={label} className="hidden overflow-x-auto rounded-2xl border border-border bg-surface p-4 sm:flex">
        {steps.map((step, index) => {
          const done = index < current || complete;
          const here = index === current && !complete;
          return (
            <li
              key={step}
              aria-current={here ? 'step' : undefined}
              className="relative flex min-w-24 flex-1 flex-col items-center text-center"
            >
              {index > 0 && (
                <span
                  aria-hidden
                  className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${index <= current || complete ? 'bg-chart' : 'bg-border'}`}
                />
              )}
              <span
                className={`relative z-10 inline-flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                  done
                    ? 'border-chart bg-chart text-brand-contrast'
                    : here
                      ? 'border-chart bg-surface text-brand ring-4 ring-chart/20'
                      : 'border-border bg-surface text-text-muted'
                }`}
              >
                {done ? <Check aria-hidden className="size-4" /> : index + 1}
              </span>
              <span className={`mt-2 px-1 text-xs ${here ? 'font-semibold text-text' : done ? 'text-text' : 'text-text-muted'}`}>
                {step}
                {done && <span className="sr-only"> (done)</span>}
                {here && <span className="sr-only"> (now)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** Shown in place of the steps when something stopped before the end. */
export function StoppedNotice({ children }: { children: string }) {
  return (
    <p className="flex items-center gap-2 rounded-2xl border border-danger/40 bg-danger/5 p-4 font-semibold text-danger">
      <XCircle aria-hidden className="size-5 shrink-0" />
      {children}
    </p>
  );
}
