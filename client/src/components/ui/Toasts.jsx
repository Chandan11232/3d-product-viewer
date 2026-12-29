import { Icon } from './Icon.jsx';

const ICONS = { success: 'check', error: 'alert', warning: 'alert', info: 'info' };

export function Toasts({ toasts, onDismiss }) {
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.type}`}>
          <Icon name={ICONS[toast.type]} />
          <span>{toast.message}</span>
          <button type="button" className="icon-btn" onClick={() => onDismiss(toast.id)} aria-label="Dismiss">
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
