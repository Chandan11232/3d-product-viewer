import { useRef } from 'react';
import { MAX_UPLOAD_MB } from '../../constants.js';
import { formatBytes, formatNumber } from '../../lib/format.js';
import { Icon } from '../ui/Icon.jsx';
import { Section } from '../ui/Section.jsx';

const SOURCE_BADGES = {
  sample: { text: 'Sample', tone: 'neutral' },
  remote: { text: 'Saved on server', tone: 'success' },
  external: { text: 'External URL', tone: 'neutral' },
  local: { text: 'Local preview', tone: 'warning' },
};

export function ModelSection({ model, stats, upload, onFile, onLoadSample }) {
  const inputRef = useRef(null);
  const badge = upload ? { text: `Uploading ${Math.round(upload.progress * 100)}%`, tone: 'info' } : SOURCE_BADGES[model.source];

  return (
    <Section title="Model" icon="cube">
      <button type="button" className="dropzone" onClick={() => inputRef.current?.click()}>
        <Icon name="upload" size={22} />
        <span>
          <strong>Upload 3D model</strong>
          <small>.glb or .gltf · up to {MAX_UPLOAD_MB} MB · or drop onto the viewer</small>
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = ''; // allow re-selecting the same file
        }}
      />

      <div className="model-card">
        <div className="model-card__head">
          <span className="model-card__name" title={model.name}>
            {model.name}
          </span>
          <span className={`badge badge--${badge.tone}`}>{badge.text}</span>
        </div>
        {upload && (
          <div className="progress progress--thin">
            <span style={{ width: `${Math.round(upload.progress * 100)}%` }} />
          </div>
        )}
        {stats && (
          <dl className="stats">
            <div><dt>Meshes</dt><dd>{formatNumber(stats.meshes)}</dd></div>
            <div><dt>Triangles</dt><dd>{formatNumber(stats.triangles)}</dd></div>
            <div><dt>Materials</dt><dd>{stats.materials}</dd></div>
            <div><dt>{model.size ? 'Size' : 'Animations'}</dt><dd>{model.size ? formatBytes(model.size) : stats.animations}</dd></div>
          </dl>
        )}
      </div>

      {model.source !== 'sample' && (
        <button type="button" className="btn btn--ghost btn--block" onClick={onLoadSample}>
          <Icon name="refresh" /> Reload sample chair
        </button>
      )}
    </Section>
  );
}
