import { Icon } from './ui/Icon.jsx';

const LABELS = {
  checking: 'Connecting…',
  online: 'API online',
  degraded: 'DB unavailable',
  offline: 'Local playground',
};

export function Header({ apiStatus, onSurprise }) {
  return (
    <header className="header">
      <div className="brand">
        <div className="brand__logo">
          <img src="/favicon.svg" alt="" width="24" height="24" />
        </div>
        <div>
          <h1>3D Product Studio</h1>
          <p>Interactive 3D Commerce &amp; Interior Visualizer</p>
        </div>
      </div>

      <div className="header__actions">
        <button type="button" className="btn btn--fun" onClick={onSurprise} title="Switch to a fun stage vibe">
          <Icon name="sparkle" size={15} /> Surprise me!
        </button>
        <span className={`status status--${apiStatus}`} title="Backend connection status">
          <span className="status__dot" />
          {LABELS[apiStatus]}
        </span>
      </div>
    </header>
  );
}
