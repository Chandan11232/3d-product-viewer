import { useState } from 'react';
import { formatDate } from '../../lib/format.js';
import { Icon } from '../ui/Icon.jsx';
import { Section } from '../ui/Section.jsx';

export function ConfigSection({ apiOnline, configs, activeId, onSave, onLoad, onDelete }) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    const ok = await onSave(name);
    setSaving(false);
    if (ok) setName('');
  };

  return (
    <Section
      title="Saved configurations"
      icon="save"
      aside={
        <button
          type="button"
          className="icon-btn"
          title="Refresh"
          disabled={!apiOnline || configs.loading}
          onClick={(event) => {
            event.preventDefault();
            configs.refresh();
          }}
        >
          <Icon name="refresh" className={configs.loading ? 'spin' : ''} />
        </button>
      }
    >
      <form className="row" onSubmit={submit}>
        <input
          className="input"
          value={name}
          maxLength={100}
          placeholder="Configuration name"
          aria-label="Configuration name"
          disabled={!apiOnline}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="submit" className="btn btn--primary" disabled={!apiOnline || saving}>
          <Icon name="save" /> {saving ? 'Saving…' : 'Save'}
        </button>
      </form>

      {!apiOnline ? (
        <p className="muted empty">Start the API server to save and load configurations.</p>
      ) : configs.items.length === 0 ? (
        <p className="muted empty">No saved configurations yet. Saves background, wireframe, lighting, material, camera and hotspots.</p>
      ) : (
        <ul className="config-list">
          {configs.items.map((config) => (
            <li key={config.id} className={`config-item ${config.id === activeId ? 'is-active' : ''}`}>
              <span className="config-item__swatch" style={{ background: config.backgroundColor }} />
              <div className="config-item__body">
                <strong className="truncate" title={config.name}>
                  {config.name}
                </strong>
                <small>
                  {formatDate(config.timestamp)}
                  {config.wireframe && ' · wireframe'}
                  {config.hotspots.length > 0 && ` · ${config.hotspots.length} hotspot${config.hotspots.length > 1 ? 's' : ''}`}
                </small>
              </div>
              <button type="button" className="icon-btn" onClick={() => onLoad(config)} title="Load configuration">
                <Icon name="play" />
              </button>
              <button
                type="button"
                className="icon-btn icon-btn--danger"
                onClick={() => onDelete(config)}
                title="Delete configuration"
              >
                <Icon name="trash" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
