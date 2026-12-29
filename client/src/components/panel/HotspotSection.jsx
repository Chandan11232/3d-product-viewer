import { Icon } from '../ui/Icon.jsx';
import { Section } from '../ui/Section.jsx';

export function HotspotSection({ hotspots, selectedId, placing, onTogglePlacing, onSelect, onUpdate, onRemove }) {
  return (
    <Section title="Hotspots" icon="pin" aside={hotspots.length || null} defaultOpen={false}>
      <button
        type="button"
        className={`btn btn--block ${placing ? 'btn--active' : 'btn--ghost'}`}
        onClick={onTogglePlacing}
        aria-pressed={placing}
      >
        <Icon name="pin" /> {placing ? 'Click the model… (Esc to cancel)' : 'Add hotspot'} <kbd>H</kbd>
      </button>

      {hotspots.length === 0 ? (
        <p className="muted empty">Annotate product features: add a hotspot, then click a point on the model.</p>
      ) : (
        <ol className="hotspot-list">
          {hotspots.map((hotspot, index) => (
            <li
              key={hotspot.id}
              className={`hotspot-item ${hotspot.id === selectedId ? 'is-selected' : ''}`}
              onFocusCapture={() => onSelect(hotspot.id)}
            >
              <span className="hotspot-item__index">{index + 1}</span>
              <div className="hotspot-item__fields">
                <input
                  className="input"
                  value={hotspot.label}
                  maxLength={80}
                  placeholder="Label"
                  aria-label={`Hotspot ${index + 1} label`}
                  onChange={(event) => onUpdate(hotspot.id, { label: event.target.value })}
                />
                <textarea
                  className="input"
                  rows={2}
                  value={hotspot.description}
                  maxLength={500}
                  placeholder="Description (optional)"
                  aria-label={`Hotspot ${index + 1} description`}
                  onChange={(event) => onUpdate(hotspot.id, { description: event.target.value })}
                />
              </div>
              <button
                type="button"
                className="icon-btn icon-btn--danger"
                onClick={() => onRemove(hotspot.id)}
                aria-label={`Delete hotspot ${index + 1}`}
              >
                <Icon name="trash" />
              </button>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
