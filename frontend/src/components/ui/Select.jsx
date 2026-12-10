import { forwardRef } from 'react';

export const Select = forwardRef(function Select(
  { label, id, error, options = [], className = '', children, ...props },
  ref
) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-xs font-semibold text-brand-navy">
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={id}
        className={`w-full rounded-xl border bg-white py-2.5 pl-3.5 pr-9 text-sm text-ink-body focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20 transition-colors ${
          error ? 'border-status-red' : 'border-surface-border-strong'
        } ${className}`}
        {...props}
      >
        {options.length > 0
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      {error && <p className="text-xs font-medium text-status-red">{error}</p>}
    </div>
  );
});
