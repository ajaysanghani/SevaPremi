import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from './lib/cn';

export type StepState = 'done' | 'current' | 'todo';

export type StepperStep = {
  label: string;
  state: StepState;
};

export type StepperProps = {
  steps: StepperStep[];
  /** Rendered inside the coached slot of the step with state='current'. */
  children?: ReactNode;
};

export function Stepper({ steps, children }: StepperProps) {
  return (
    <ol className="flex flex-col" aria-label="Progress">
      {steps.map((step, i) => {
        const isLast = i === steps.length - 1;
        return (
          <li key={i} className="flex gap-3">
            {/* Track column */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  step.state === 'done' && 'bg-primary text-primary-foreground',
                  step.state === 'current' &&
                    'bg-primary text-primary-foreground ring-primary/20 ring-2',
                  step.state === 'todo' && 'bg-surface-sunken text-ink-muted ring-border ring-1',
                )}
                aria-hidden="true"
              >
                {step.state === 'done' ? <Check size={12} strokeWidth={3} /> : i + 1}
              </div>
              {!isLast && (
                <div
                  className={cn(
                    'mt-1 min-h-[1.5rem] w-px flex-1',
                    step.state === 'done' ? 'bg-primary/30' : 'bg-border',
                  )}
                  aria-hidden="true"
                />
              )}
            </div>
            {/* Content column */}
            <div className={cn('min-w-0 pb-5', isLast && 'pb-0')}>
              <p
                className={cn(
                  'mt-0.5 text-sm font-medium leading-tight',
                  step.state === 'todo' ? 'text-ink-muted' : 'text-ink',
                )}
              >
                {step.label}
              </p>
              {step.state === 'current' && children && (
                <div className="text-ink-muted mt-2 text-sm">{children}</div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
