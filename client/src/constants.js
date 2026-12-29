/** Environment presets. `id`s are mirrored in server/src/constants.js (ENVIRONMENTS). */
export const ENVIRONMENTS = [
  { id: 'none', label: 'None — lights only' },
  { id: 'room', label: 'Soft room (procedural)' },
  { id: 'studio', label: 'Photo studio (HDRI)', url: '/hdri/studio_small_09_1k.hdr' },
  { id: 'sunset', label: 'Venice sunset (HDRI)', url: '/hdri/venice_sunset_1k.hdr' },
  { id: 'esplanade', label: 'Royal esplanade (HDRI)', url: '/hdri/royal_esplanade_1k.hdr' },
];

export const SAMPLE_MODEL = {
  url: '/models/SheenChair.glb',
  name: 'Sheen Chair (sample)',
};

export const BACKGROUND_PRESETS = ['#16171d', '#2b2f3a', '#0f1b2d', '#f4f4f5', '#ffffff', '#efe7dc'];

export const ACCEPTED_EXTENSIONS = ['glb', 'gltf'];

export const MAX_UPLOAD_MB = 50;

export const DEFAULT_SETTINGS = Object.freeze({
  name: '',
  backgroundColor: '#16171d',
  wireframe: false,
  environment: 'room',
  showEnvironmentBackground: false,
  autoRotate: false,
  material: { enabled: false, color: '#c9a27e', metalness: 0.1, roughness: 0.55 },
  hotspots: [],
});
