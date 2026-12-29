import { useRef } from 'react';
import { ColorField } from '../ui/ColorField.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Section } from '../ui/Section.jsx';
import { Slider } from '../ui/Slider.jsx';
import { Toggle } from '../ui/Toggle.jsx';

const MATERIAL_PRESETS = ['#c9a27e', '#8b5e3c', '#2f4858', '#b23a48', '#d9d9d9', '#1f1f1f'];

export function MaterialSection({ material, textureName, onChange, onTexture }) {
  const inputRef = useRef(null);
  const disabled = !material.enabled;

  return (
    <Section title="Material" icon="palette" defaultOpen={false}>
      <Toggle label="Override model material" checked={material.enabled} onChange={(enabled) => onChange({ enabled })} />
      <ColorField
        label="Base color"
        value={material.color}
        presets={MATERIAL_PRESETS}
        disabled={disabled}
        onChange={(color) => onChange({ color })}
      />
      <Slider label="Metalness" value={material.metalness} disabled={disabled} onChange={(metalness) => onChange({ metalness })} />
      <Slider label="Roughness" value={material.roughness} disabled={disabled} onChange={(roughness) => onChange({ roughness })} />

      <div className="field">
        <span className="field__label">Texture (base color map)</span>
        <div className="row">
          <button type="button" className="btn btn--ghost" onClick={() => inputRef.current?.click()}>
            <Icon name="image" /> {textureName ? 'Replace' : 'Upload image'}
          </button>
          {textureName && (
            <button type="button" className="btn btn--ghost" onClick={() => onTexture(null)}>
              <Icon name="close" /> Clear
            </button>
          )}
        </div>
        {textureName && <small className="muted truncate">{textureName}</small>}
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onTexture(file);
            event.target.value = '';
          }}
        />
      </div>
    </Section>
  );
}
