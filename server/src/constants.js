/** Environment presets understood by the client viewer. Kept in sync with client/src/constants.js. */
export const ENVIRONMENTS = Object.freeze(['none', 'room', 'studio', 'sunset', 'esplanade']);

export const MODEL_FORMATS = Object.freeze(['glb', 'gltf']);

export const MIME_TYPES = Object.freeze({
  glb: 'model/gltf-binary',
  gltf: 'model/gltf+json',
});

export const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export const MAX_HOTSPOTS = 50;
