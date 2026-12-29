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
    label: 'Sunny Showroom',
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
    label: 'Blueprint CAD',
    emoji: '📐',
    backgroundColor: '#0f2350',
    wireframe: true,
    environment: 'room',
    showEnvironmentBackground: false,
    autoRotate: true,
  },
  {
    id: 'gallery',
    label: 'Soft Gallery',
    emoji: '🖼️',
    backgroundColor: '#e0f2fe',
    wireframe: false,
    environment: 'esplanade',
    showEnvironmentBackground: false,
    autoRotate: false,
  },
];

export const MATERIAL_FINISHES = [
  { id: 'terracotta', label: 'Terracotta Fabric', swatch: '#d96b43', color: '#d96b43', metalness: 0.0, roughness: 0.88 },
  { id: 'oak', label: 'Warm Oak', swatch: '#b68656', color: '#b68656', metalness: 0.05, roughness: 0.65 },
  { id: 'brass', label: 'Brushed Brass', swatch: '#d4af37', color: '#d4af37', metalness: 0.9, roughness: 0.25 },
  { id: 'charcoal', label: 'Matte Charcoal', swatch: '#2b2d35', color: '#2b2d35', metalness: 0.1, roughness: 0.78 },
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
