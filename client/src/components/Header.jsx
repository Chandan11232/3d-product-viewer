const LABELS = {
  checking: 'Connecting…',
  online: 'API online',
  degraded: 'Database unavailable',
  offline: 'API offline — local mode',
};

export function Header({ apiStatus }) {
  return (
    <header className="header">
      <div className="brand">
        <img src="/favicon.svg" alt="" width="28" height="28" />
        <div>
          <h1>3D Product Viewer</h1>
          <p>React · Three.js · Express · MongoDB</p>
        </div>
      </div>
      <span className={`status status--${apiStatus}`} title="Backend connection status">
        <span className="status__dot" />
        {LABELS[apiStatus]}
      </span>
    </header>
  );
}
