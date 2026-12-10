export function Card({ hover = false, padding = 'md', className = '', children, ...props }) {
  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      className={`rounded-card bg-surface-base border border-surface-border shadow-soft ${
        hover ? 'transition-all duration-200 hover:-translate-y-1 hover:shadow-lift hover:border-brand-accent/50' : ''
      } ${paddings[padding] ?? paddings.md} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
