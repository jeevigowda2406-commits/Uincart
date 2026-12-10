import { forwardRef } from 'react';

export const Input = forwardRef(function Input(
  { label, id, error, helperText, className = '', leftIcon: LeftIcon, ...props },
  ref
) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-xs font-semibold text-brand-navy">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {LeftIcon && (
          <LeftIcon
            className="pointer-events-none absolute left-3 h-4 w-4 text-ink-subtle"
            aria-hidden="true"
          />
        )}
        <input
          ref={ref}
          id={id}
          className={`w-full rounded-xl border bg-white py-2.5 text-sm text-ink-body placeholder:text-ink-subtle focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20 transition-colors ${
            LeftIcon ? 'pl-9 pr-3.5' : 'px-3.5'
          } ${
            error ? 'border-status-red focus:border-status-red focus:ring-status-red/20' : 'border-surface-border-strong'
          } ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-xs font-medium text-status-red">{error}</p>}
      {!error && helperText && <p className="text-xs text-ink-muted">{helperText}</p>}
    </div>
  );
});
