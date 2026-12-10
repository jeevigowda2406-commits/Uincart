import { Check } from 'lucide-react';

export function Stepper({ steps = [], currentStep = 0 }) {
  return (
    <div
      role="list"
      aria-label="Progress steps"
      className="grid grid-cols-1 md:grid-cols-5 gap-3"
    >
      {steps.map((step, idx) => {
        const completed = idx < currentStep;
        const active = idx === currentStep;
        return (
          <div
            key={step.label}
            role="listitem"
            aria-current={active ? 'step' : undefined}
            className={`rounded-xl border p-3.5 transition-colors ${
              active
                ? 'border-brand-accent/50 bg-brand-lavender'
                : completed
                  ? 'border-surface-border bg-surface-muted/70'
                  : 'border-surface-border bg-surface-base opacity-70'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  completed
                    ? 'bg-status-green text-white'
                    : active
                      ? 'bg-brand-accent text-white'
                      : 'bg-surface-muted text-ink-muted'
                }`}
              >
                {completed ? <Check className="h-4 w-4" aria-hidden="true" /> : idx + 1}
              </span>
              <span className="text-sm font-semibold text-brand-navy">{step.label}</span>
            </div>
            {step.description && (
              <p className="mt-1.5 text-xs text-ink-muted">{step.description}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
