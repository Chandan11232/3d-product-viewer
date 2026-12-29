import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { collectStats, disposeMaterial, disposeObject, normalizeModel, toArray } from './utils.js';

const TARGET_SIZE = 2; // every model is normalised to fit a 2-unit cube
const CLICK_TOLERANCE_PX = 5;
const OCCLUSION_INTERVAL_MS = 120;
const DRACO_DECODER_PATH = 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/';

/**
 * Framework-agnostic Three.js viewer. React owns UI state and calls these
 * imperative methods; the engine owns the scene graph, render loop and GPU resources.
 *
 * Callbacks:
 *   onPlaceHotspot([x, y, z])  - user clicked the model while in placement mode
 *   onHotspotSelect(id)        - user clicked a hotspot marker
 */
export class ViewerEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.model = null;
    this.mixer = null;
    this.wireframe = false;
    this.placementMode = false;
    this.materialOverride = { enabled: false, color: '#ffffff', metalness: 0, roughness: 0.5 };
    this.hotspots = new Map(); // id -> { object, element }
    this.environmentCache = new Map();
    this.environmentId = 'none';
    this.showEnvironmentBackground = false;
    this.backgroundColor = new THREE.Color('#16171d');
    this.loadToken = 0;
    this.lastOcclusionCheck = 0;

    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.#initRenderer();
    this.#initScene();
    this.#initLights();
    this.#initControls();
    this.#initLoaders();
    this.#initEvents();

    this.renderer.setAnimationLoop(this.#tick);
  }

  // ---------------------------------------------------------------------------
  // Setup
  // ---------------------------------------------------------------------------

  #initRenderer() {
    const { clientWidth: width, clientHeight: height } = this.container;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.classList.add('viewer-canvas');
    this.container.appendChild(this.renderer.domElement);

    // HTML overlay renderer for hotspot labels (crisp text, regular DOM events, CSS styling)
    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(width, height);
    this.labelRenderer.domElement.className = 'viewer-labels';
    this.container.appendChild(this.labelRenderer.domElement);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
  }

  #initScene() {
    const { clientWidth: width, clientHeight: height } = this.container;
    this.scene = new THREE.Scene();
    this.scene.background = this.backgroundColor;

    this.camera = new THREE.PerspectiveCamera(40, width / height || 1, 0.01, 100);
    this.camera.position.set(3, 2, 4);

    // Invisible ground that only shows the shadow cast by the model
    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.ShadowMaterial({ opacity: 0.22 }),
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
  }

  #initLights() {
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);

    this.directionalLight = new THREE.DirectionalLight(0xffffff, 2.2);
    this.directionalLight.position.set(4, 6, 4);
    this.directionalLight.castShadow = true;
    this.directionalLight.shadow.mapSize.set(2048, 2048);
    this.directionalLight.shadow.bias = -0.0005;
    this.directionalLight.shadow.normalBias = 0.02;
    Object.assign(this.directionalLight.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 20 });

    this.scene.add(this.ambientLight, this.directionalLight);
  }

  #initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.screenSpacePanning = true; // pan parallel to the screen (intuitive for product shots)
    this.controls.autoRotateSpeed = 1.5;
    this.controls.maxPolarAngle = Math.PI * 0.95;
  }

  #initLoaders() {
    const draco = new DRACOLoader().setDecoderPath(DRACO_DECODER_PATH);
    this.gltfLoader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
    this.dracoLoader = draco;
    this.hdrLoader = new HDRLoader();
    this.textureLoader = new THREE.TextureLoader();
  }

  #initEvents() {
    this.resizeObserver = new ResizeObserver(() => this.#resize());
    this.resizeObserver.observe(this.container);

    const canvas = this.renderer.domElement;
    this.onPointerDown = (event) => {
      this.pointerDownAt = { x: event.clientX, y: event.clientY };
    };
    this.onPointerUp = (event) => {
      const start = this.pointerDownAt;
      this.pointerDownAt = null;
      if (!start || event.button !== 0) return;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved <= CLICK_TOLERANCE_PX) this.#handleClick(event); // a click, not an orbit drag
    };
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
  }

  // ---------------------------------------------------------------------------
  // Render loop
  // ---------------------------------------------------------------------------

  #tick = () => {
    const delta = this.clock.getDelta();
    this.mixer?.update(delta);
    this.controls.update(delta);
    this.#updateHotspotOcclusion();
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  };

  #resize() {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.labelRenderer.setSize(width, height);
  }

  // ---------------------------------------------------------------------------
  // Model loading
  // ---------------------------------------------------------------------------

  /**
   * Loads a GLB/GLTF from a URL or a local File. Concurrent calls are safe:
   * only the most recent request is applied (stale loads are discarded).
   */
  async loadModel(source, { onProgress } = {}) {
    const token = ++this.loadToken;
    const isFile = source instanceof File;
    const url = isFile ? URL.createObjectURL(source) : source;

    try {
      const gltf = await this.gltfLoader.loadAsync(url, (event) => {
        if (token === this.loadToken) onProgress?.(event.total ? event.loaded / event.total : null);
      });

      if (token !== this.loadToken) {
        disposeObject(gltf.scene);
        return null;
      }

      this.#setModel(gltf);
      return { ...collectStats(gltf.scene), animations: gltf.animations.length };
    } finally {
      if (isFile) URL.revokeObjectURL(url);
    }
  }

  #setModel(gltf) {
    this.#removeModel();

    const root = gltf.scene;
    root.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
      node.userData.originalMaterial = node.material;
    });

    const { pivot, height } = normalizeModel(root, TARGET_SIZE);
    this.model = pivot;
    this.scene.add(pivot);
    this.ground.position.y = -height / 2 - 0.001;

    if (gltf.animations.length) {
      this.mixer = new THREE.AnimationMixer(root);
      gltf.animations.forEach((clip) => this.mixer.clipAction(clip).play());
    }

    this.#applyMaterials();
    this.frameModel();
  }

  #removeModel() {
    if (!this.model) return;
    this.mixer?.stopAllAction();
    this.mixer = null;
    this.scene.remove(this.model);
    // Restore originals first so the shared override material survives model swaps.
    this.model.traverse((node) => {
      if (node.isMesh) node.material = node.userData.originalMaterial;
    });
    disposeObject(this.model);
    this.model = null;
  }

  // ---------------------------------------------------------------------------
  // Camera
  // ---------------------------------------------------------------------------

  /** Positions the camera so the normalised model fills the view, and stores it as "home". */
  frameModel() {
    const radius = (TARGET_SIZE * Math.sqrt(3)) / 2; // bounding sphere of the normalised cube
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const distance = (radius / Math.sin(fov / 2)) * 0.85;

    const direction = new THREE.Vector3(0.9, 0.45, 1.2).normalize();
    this.camera.position.copy(direction.multiplyScalar(distance));
    this.camera.near = distance / 100;
    this.camera.far = distance * 20;
    this.camera.updateProjectionMatrix();

    this.controls.target.set(0, 0, 0);
    this.controls.minDistance = radius * 0.4;
    this.controls.maxDistance = distance * 4;
    this.controls.update();
    this.controls.saveState();
  }

  resetCamera() {
    this.controls.reset();
  }

  /** Snaps the camera to a preset angle around the normalized model. */
  setCameraPreset(preset) {
    const directions = {
      iso: [0.9, 0.45, 1.2],
      front: [0, 0.12, 1.5],
      side: [1.5, 0.12, 0],
      top: [0.01, 1.5, 0.25],
    };
    const dir = directions[preset];
    if (!dir) return;
    const radius = (TARGET_SIZE * Math.sqrt(3)) / 2;
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const distance = (radius / Math.sin(fov / 2)) * 0.85;
    this.camera.position.fromArray(dir).normalize().multiplyScalar(distance);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  getCameraState() {
    const round = (v) => v.toArray().map((n) => Number(n.toFixed(4)));
    return { position: round(this.camera.position), target: round(this.controls.target) };
  }

  setCameraState({ position, target }) {
    this.camera.position.fromArray(position);
    this.controls.target.fromArray(target);
    this.controls.update();
  }

  setAutoRotate(enabled) {
    this.controls.autoRotate = enabled;
  }

  // ---------------------------------------------------------------------------
  // Appearance
  // ---------------------------------------------------------------------------

  setBackgroundColor(hex) {
    this.backgroundColor.set(hex);
    this.#applyBackground();
  }

  setWireframe(enabled) {
    this.wireframe = enabled;
    this.#applyMaterials();
  }

  /** Replaces every mesh material with one shared PBR material (color / metalness / roughness / texture). */
  setMaterialOverride({ enabled, color, metalness, roughness }) {
    this.materialOverride = { ...this.materialOverride, enabled, color, metalness, roughness };
    if (!this.overrideMaterial) this.overrideMaterial = new THREE.MeshStandardMaterial();
    this.overrideMaterial.color.set(color);
    this.overrideMaterial.metalness = metalness;
    this.overrideMaterial.roughness = roughness;
    this.#applyMaterials();
  }

  /** Applies an image file as the base-color texture of the override material (null clears it). */
  async setTexture(file) {
    if (!this.overrideMaterial) this.overrideMaterial = new THREE.MeshStandardMaterial();
    this.overrideMaterial.map?.dispose();
    this.overrideMaterial.map = null;

    if (file) {
      const url = URL.createObjectURL(file);
      try {
        const texture = await this.textureLoader.loadAsync(url);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.flipY = false; // glTF UV convention
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        this.overrideMaterial.map = texture;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    this.overrideMaterial.needsUpdate = true;
  }

  #applyMaterials() {
    if (!this.model) return;
    const { enabled } = this.materialOverride;

    this.model.traverse((node) => {
      if (!node.isMesh) return;
      node.material = enabled && this.overrideMaterial ? this.overrideMaterial : node.userData.originalMaterial;
      toArray(node.material).forEach((material) => {
        material.wireframe = this.wireframe;
      });
    });
  }

  /**
   * Image-based lighting. "room" is generated procedurally (no download);
   * HDRI presets are loaded once, prefiltered with PMREM and cached.
   */
  async setEnvironment(id, url) {
    this.environmentId = id;
    let texture = null;

    if (id === 'room') {
      if (!this.environmentCache.has(id)) {
        const room = new RoomEnvironment();
        this.environmentCache.set(id, this.pmrem.fromScene(room, 0.04).texture);
        room.dispose?.();
      }
      texture = this.environmentCache.get(id);
    } else if (url) {
      if (!this.environmentCache.has(id)) {
        const hdr = await this.hdrLoader.loadAsync(url);
        const envMap = this.pmrem.fromEquirectangular(hdr).texture;
        hdr.dispose();
        this.environmentCache.set(id, envMap);
      }
      texture = this.environmentCache.get(id);
    }

    if (this.environmentId !== id) return; // a newer request superseded this one
    this.scene.environment = texture;
    // With IBL the ambient light would wash out contrast, so dim it.
    this.ambientLight.intensity = texture ? 0.15 : 0.6;
    this.#applyBackground();
  }

  setShowEnvironmentBackground(enabled) {
    this.showEnvironmentBackground = enabled;
    this.#applyBackground();
  }

  #applyBackground() {
    const useEnv = this.showEnvironmentBackground && this.scene.environment;
    this.scene.background = useEnv ? this.scene.environment : this.backgroundColor;
    this.scene.backgroundBlurriness = useEnv ? 0.35 : 0;
    this.ground.visible = !useEnv;
  }

  // ---------------------------------------------------------------------------
  // Hotspots
  // ---------------------------------------------------------------------------

  setPlacementMode(enabled) {
    this.placementMode = enabled;
    this.renderer.domElement.classList.toggle('is-placing', enabled);
  }

  /** Reconciles markers with the given list (create / update / remove), like a tiny virtual DOM. */
  setHotspots(hotspots, selectedId = null) {
    const nextIds = new Set(hotspots.map((h) => h.id));

    for (const [id, entry] of this.hotspots) {
      if (!nextIds.has(id)) {
        entry.object.removeFromParent();
        entry.element.remove();
        this.hotspots.delete(id);
      }
    }

    hotspots.forEach((hotspot, index) => {
      let entry = this.hotspots.get(hotspot.id);
      if (!entry) {
        entry = this.#createHotspot(hotspot.id);
        this.hotspots.set(hotspot.id, entry);
      }
      entry.object.position.fromArray(hotspot.position);
      entry.element.querySelector('.hotspot__index').textContent = String(index + 1);
      entry.element.querySelector('.hotspot__title').textContent = hotspot.label;
      entry.element.querySelector('.hotspot__text').textContent = hotspot.description || '';
      entry.element.classList.toggle('is-selected', hotspot.id === selectedId);
      entry.element.setAttribute('aria-label', `Hotspot ${index + 1}: ${hotspot.label}`);
    });
  }

  #createHotspot(id) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'hotspot';
    element.innerHTML =
      '<span class="hotspot__index"></span>' +
      '<span class="hotspot__card"><strong class="hotspot__title"></strong><span class="hotspot__text"></span></span>';
    element.addEventListener('pointerdown', (event) => event.stopPropagation());
    element.addEventListener('click', (event) => {
      event.stopPropagation();
      this.callbacks.onHotspotSelect?.(id);
    });

    const object = new CSS2DObject(element);
    this.scene.add(object);
    return { object, element };
  }

  /** Dims hotspots hidden behind the model (throttled ray casts from the camera). */
  #updateHotspotOcclusion() {
    const now = performance.now();
    if (!this.model || this.hotspots.size === 0 || now - this.lastOcclusionCheck < OCCLUSION_INTERVAL_MS) return;
    this.lastOcclusionCheck = now;

    const direction = new THREE.Vector3();
    for (const { object, element } of this.hotspots.values()) {
      direction.subVectors(object.position, this.camera.position);
      const distance = direction.length();
      this.raycaster.set(this.camera.position, direction.normalize());
      this.raycaster.far = distance - 0.03;
      const occluded = this.raycaster.intersectObject(this.model, true).length > 0;
      element.classList.toggle('is-occluded', occluded);
    }
    this.raycaster.far = Infinity;
  }

  #handleClick(event) {
    if (!this.placementMode || !this.model) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const [hit] = this.raycaster.intersectObject(this.model, true);
    if (!hit) return;

    // Nudge the marker slightly off the surface along its normal so it isn't self-occluded.
    const point = hit.point.clone();
    if (hit.face) {
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      point.addScaledVector(normal, 0.02);
    }
    this.callbacks.onPlaceHotspot?.(point.toArray().map((n) => Number(n.toFixed(4))));
  }

  // ---------------------------------------------------------------------------
  // Utilities & teardown
  // ---------------------------------------------------------------------------

  screenshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.controls.dispose();

    this.#removeModel();
    this.setHotspots([]);
    this.environmentCache.forEach((texture) => texture.dispose());
    this.environmentCache.clear();
    disposeMaterial(this.overrideMaterial);
    this.ground.geometry.dispose();
    this.ground.material.dispose();
    this.pmrem.dispose();
    this.dracoLoader.dispose();
    this.renderer.dispose();

    this.renderer.domElement.remove();
    this.labelRenderer.domElement.remove();
  }
}
