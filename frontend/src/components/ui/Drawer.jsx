import { useEffect } from 'react';
import { X } from 'lucide-react';

export function Drawer({
  isOpen,
  onClose,
  title,
  position = 'right',
  widthClass = 'max-w-md',
  children,
  footer,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`fixed inset-0 z-50 flex ${
        position === 'left' ? 'justify-start' : 'justify-end'
      } bg-brand-navy/45 backdrop-blur-sm`}
    >
      {position === 'right' && <div className="flex-1" onClick={onClose} aria-hidden="true" />}
      <div
        className={`relative z-10 w-full ${widthClass} h-full bg-surface-base shadow-lift border-surface-border ${
          position === 'left' ? 'border-r' : 'border-l'
        } flex flex-col`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-border">
          <h2 className="font-display text-lg font-bold text-brand-navy">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-full p-1.5 text-ink-muted hover:bg-brand-lavender hover:text-brand-navy transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        {footer && (
          <div className="border-t border-surface-border bg-surface-muted p-6">{footer}</div>
        )}
      </div>
      {position === 'left' && <div className="flex-1" onClick={onClose} aria-hidden="true" />}
    </div>
  );
}
