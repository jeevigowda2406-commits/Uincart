import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  success: 'border-status-green/30 bg-status-green-bg text-status-green',
  error: 'border-status-red/30 bg-status-red-bg text-status-red',
  info: 'border-brand-accent/30 bg-brand-lavender text-brand-navy',
};

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

export function Toast({ message, type = 'info', onClose }) {
  if (!message) return null;
  const Icon = ICONS[type] || Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lift max-w-sm ${STYLES[type] || STYLES.info}`}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <p className="text-sm font-semibold">{message}</p>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="ml-auto rounded-full p-1 hover:bg-black/5"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
