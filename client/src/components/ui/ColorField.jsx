import { useEffect, useId, useState } from 'react';

const HEX = /^#[0-9a-f]{6}$/i;

/** Native color picker + editable hex input + optional preset swatches. */
export function ColorField({ label, value, onChange, presets = [], disabled = false }) {
  const id = useId();
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  const commit = (next) => {
    const normalized = next.startsWith('#') ? next : `#${next}`;
    if (HEX.test(normalized)) onChange(normalized.toLowerCase());
    else setDraft(value);
  };

  return (
    <div className={`field ${disabled ? 'is-disabled' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className="color-field">
        <input
          id={id}
          type="color"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          aria-label={`${label} picker`}
        />
        <input
          className="input input--mono"
          value={draft}
          disabled={disabled}
          maxLength={7}
          spellCheck={false}
          aria-label={`${label} hex value`}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => commit(draft)}
          onKeyDown={(event) => event.key === 'Enter' && commit(draft)}
        />
      </div>
      {presets.length > 0 && (
        <div className="swatches" role="group" aria-label={`${label} presets`}>
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`swatch ${preset === value ? 'is-active' : ''}`}
              style={{ background: preset }}
              disabled={disabled}
              onClick={() => onChange(preset)}
              title={preset}
              aria-label={`Use ${preset}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
