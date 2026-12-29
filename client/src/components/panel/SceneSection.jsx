import { BACKGROUND_PRESETS, ENVIRONMENTS, VIBE_PRESETS } from '../../constants.js';
import { ColorField } from '../ui/ColorField.jsx';
import { Section } from '../ui/Section.jsx';
import { Toggle } from '../ui/Toggle.jsx';

export function SceneSection({ settings, onChange, onApplyVibe }) {
  const hasEnvironment = settings.environment !== 'none';
  const envBackground = settings.showEnvironmentBackground && hasEnvironment;

  return (
    <Section title="Scene & vibes" icon="eye">
      <div className="field">
        <span className="field__label">Quick stage vibes</span>
        <div className="vibe-grid">
          {VIBE_PRESETS.map((vibe) => {
            const active =
              settings.backgroundColor === vibe.backgroundColor &&
              settings.wireframe === vibe.wireframe &&
              settings.environment === vibe.environment;
            return (
              <button
                key={vibe.id}
                type="button"
                className={`vibe-chip ${active ? 'is-active' : ''}`}
                onClick={() => onApplyVibe(vibe)}
              >
                <span className="vibe-chip__emoji" aria-hidden="true">{vibe.emoji}</span>
                <span>{vibe.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <ColorField
        label="Background color"
        value={settings.backgroundColor}
        presets={BACKGROUND_PRESETS}
        disabled={envBackground}
        onChange={(backgroundColor) => onChange({ backgroundColor })}
      />

      <Toggle label="Wireframe mode" hint="W" checked={settings.wireframe} onChange={(wireframe) => onChange({ wireframe })} />
      <Toggle label="Auto-rotate" hint="A" checked={settings.autoRotate} onChange={(autoRotate) => onChange({ autoRotate })} />

      <div className="field">
        <label className="field__label" htmlFor="environment">
          Environment lighting
        </label>
        <select
          id="environment"
          className="input"
          value={settings.environment}
          onChange={(event) => onChange({ environment: event.target.value })}
        >
          {ENVIRONMENTS.map((env) => (
            <option key={env.id} value={env.id}>
              {env.label}
            </option>
          ))}
        </select>
      </div>

      <Toggle
        label="Show environment as background"
        checked={envBackground}
        disabled={!hasEnvironment}
        onChange={(showEnvironmentBackground) => onChange({ showEnvironmentBackground })}
      />
    </Section>
  );
}
