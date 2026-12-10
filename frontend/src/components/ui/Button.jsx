import { forwardRef } from 'react';

const VARIANTS = {
  primary:
    'bg-brand-navy text-white hover:bg-brand-accent focus-visible:ring-brand-accent shadow-sm',
  secondary:
    'bg-white text-brand-navy border border-surface-border-strong hover:bg-brand-lavender focus-visible:ring-brand-accent',
  accent:
    'bg-brand-accent text-white hover:bg-brand-navy focus-visible:ring-brand-accent shadow-sm',
  ghost:
    'bg-transparent text-brand-navy hover:bg-brand-lavender focus-visible:ring-brand-accent',
  danger:
    'bg-status-red text-white hover:opacity-90 focus-visible:ring-status-red shadow-sm',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-sm rounded-xl',
};

export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    as: Component = 'button',
    className = '',
    type = 'button',
    children,
    ...props
  },
  ref
) {
  const isButton = Component === 'button';

  return (
    <Component
      ref={ref}
      {...(isButton ? { type, disabled: disabled || loading } : {})}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </Component>
  );
});
