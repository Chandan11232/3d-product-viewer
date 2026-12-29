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

export const BACKGROUND_PRESETS = ['#fef6e4', '#e0f2fe', '#fce7f3', '#dcfce7', '#1e1b4b', '#18181b'];

export const VIBE_PRESETS = [
  {
    id: 'sunny',
    label: 'Sunny Studio',
    emoji: '☀️',
    backgroundColor: '#fef6e4',
    wireframe: false,
    environment: 'studio',
    showEnvironmentBackground: false,
    autoRotate: false,
  },
  {
    id: 'sunset',
    label: 'Golden Hour',
    emoji: '🌅',
    backgroundColor: '#2d1b3d',
    wireframe: false,
    environment: 'sunset',
    showEnvironmentBackground: true,
    autoRotate: true,
  },
  {
    id: 'blueprint',
    label: 'Blueprint',
    emoji: '📐',
    backgroundColor: '#0f2350',
    wireframe: true,
    environment: 'room',
    showEnvironmentBackground: false,
    autoRotate: true,
  },
  {
    id: 'bubblegum',
    label: 'Pop Studio',
    emoji: '🍬',
    backgroundColor: '#fce7f3',
    wireframe: false,
    environment: 'room',
    showEnvironmentBackground: false,
    autoRotate: false,
  },
];

export const MATERIAL_FINISHES = [
  { id: 'gold', label: 'Brushed Gold', swatch: '#f5b942', color: '#e6b85c', metalness: 0.9, roughness: 0.25 },
  { id: 'chrome', label: 'Chrome', swatch: '#cbd5e1', color: '#e2e8f0', metalness: 1.0, roughness: 0.08 },
  { id: 'clay', label: 'Soft Clay', swatch: '#ff8a65', color: '#ff8a65', metalness: 0.0, roughness: 0.85 },
  { id: 'mint', label: 'Candy Mint', swatch: '#34d399', color: '#34d399', metalness: 0.15, roughness: 0.2 },
];

export const CAMERA_PRESETS = [
  { id: 'iso', label: 'Iso' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'top', label: 'Top' },
];

export const ACCEPTED_EXTENSIONS = ['glb', 'gltf'];

export const MAX_UPLOAD_MB = 50;

export const DEFAULT_SETTINGS = Object.freeze({
  name: '',
  backgroundColor: '#fef6e4',
  wireframe: false,
  environment: 'studio',
  showEnvironmentBackground: false,
  autoRotate: false,
  material: { enabled: false, color: '#ff8a65', metalness: 0.1, roughness: 0.55 },
  hotspots: [],
});
