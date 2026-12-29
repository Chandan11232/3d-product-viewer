import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api/client.js';
import { Header } from './components/Header.jsx';
import { ConfigSection } from './components/panel/ConfigSection.jsx';
import { HotspotSection } from './components/panel/HotspotSection.jsx';
import { MaterialSection } from './components/panel/MaterialSection.jsx';
import { ModelSection } from './components/panel/ModelSection.jsx';
import { SceneSection } from './components/panel/SceneSection.jsx';
import { Toasts } from './components/ui/Toasts.jsx';
import { Viewport } from './components/Viewport.jsx';
import { ACCEPTED_EXTENSIONS, DEFAULT_SETTINGS, MAX_UPLOAD_MB, SAMPLE_MODEL, VIBE_PRESETS } from './constants.js';
import { useApiHealth } from './hooks/useApiHealth.js';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts.js';
import { useSavedConfigs } from './hooks/useSavedConfigs.js';
import { useToasts } from './hooks/useToasts.js';
import { useViewerSync } from './hooks/useViewerSync.js';
import { createId, fileExtension, fileNameFromUrl } from './lib/format.js';

const MAX_HOTSPOTS = 50;
const SAMPLE = { name: SAMPLE_MODEL.name, url: SAMPLE_MODEL.url, id: null, source: 'sample', size: null };

export default function App() {
  const [engine, setEngine] = useState(null);
  const [settings, setSettings] = useState(() => structuredClone(DEFAULT_SETTINGS));
  const [model, setModel] = useState(SAMPLE); // { name, url, id, source: sample|remote|external|local, size }
  const [modelStats, setModelStats] = useState(null);
  const [loading, setLoading] = useState(null); // { label, progress }
  const [upload, setUpload] = useState(null); // { progress }
  const [placing, setPlacing] = useState(false);
  const [selectedHotspotId, setSelectedHotspotId] = useState(null);
  const [activeConfigId, setActiveConfigId] = useState(null);
  const [textureName, setTextureName] = useState(null);

  const viewportRef = useRef(null);
  const loadRequest = useRef(0);
  const uploadRequest = useRef(0);

  const { toasts, notify, dismiss } = useToasts();
  const apiStatus = useApiHealth();
  const apiOnline = apiStatus === 'online';
  const reportError = useCallback((err) => notify(err?.message ?? String(err), 'error'), [notify]);
  const configs = useSavedConfigs({ enabled: apiOnline, onError: reportError });

  useViewerSync(engine, settings, selectedHotspotId, reportError);
  useEffect(() => engine?.setPlacementMode(placing), [engine, placing]);

  // ----- settings helpers -----------------------------------------------------

  const updateSettings = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), []);
  const updateMaterial = useCallback(
    (patch) => setSettings((s) => ({ ...s, material: { ...s.material, ...patch } })),
    [],
  );
  const resetHotspots = () => {
    setSettings((s) => ({ ...s, hotspots: [] }));
    setSelectedHotspotId(null);
    setPlacing(false);
  };

  // ----- model loading --------------------------------------------------------

  /** Loads a model into the engine with progress UI. Returns true on success. */
  const loadIntoViewer = useCallback(
    async (source, label) => {
      if (!engine) return false;
      const request = ++loadRequest.current;
      setLoading({ label, progress: null });
      try {
        const stats = await engine.loadModel(source, {
          onProgress: (progress) => setLoading({ label, progress }),
        });
        if (stats) setModelStats(stats);
        return Boolean(stats);
      } catch (err) {
        notify(`Could not load model: ${err.message}`, 'error');
        return false;
      } finally {
        if (request === loadRequest.current) setLoading(null);
      }
    },
    [engine, notify],
  );

  // Load the sample product as soon as the viewer is ready.
  useEffect(() => {
    if (engine) loadIntoViewer(SAMPLE.url, 'Loading sample model…');
  }, [engine, loadIntoViewer]);

  const cancelPendingUpload = () => {
    uploadRequest.current += 1;
    setUpload(null);
  };

  const loadSample = () => {
    cancelPendingUpload();
    resetHotspots();
    setActiveConfigId(null);
    setModel(SAMPLE);
    loadIntoViewer(SAMPLE.url, 'Loading sample model…');
  };

  /** Previews the file immediately, and in parallel uploads it so it can be referenced by saved configs. */
  const handleModelFile = async (file) => {
    if (!ACCEPTED_EXTENSIONS.includes(fileExtension(file.name))) {
      notify('Please choose a .glb or .gltf file.', 'warning');
      return;
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      notify(`File is larger than ${MAX_UPLOAD_MB} MB.`, 'warning');
      return;
    }

    const request = ++uploadRequest.current;
    resetHotspots();
    setActiveConfigId(null);
    setModel({ name: file.name, url: null, id: null, source: 'local', size: file.size });
    const preview = loadIntoViewer(file, `Loading ${file.name}…`);

    if (!apiOnline) {
      notify('API offline — model is previewed locally and not uploaded.', 'warning');
      return;
    }

    setUpload({ progress: 0 });
    try {
      const { data } = await api.uploadModel(file, (progress) => {
        if (request === uploadRequest.current) setUpload({ progress });
      });
      if (request !== uploadRequest.current) return;
      setModel({ name: data.originalName, url: data.url, id: data.id, source: 'remote', size: data.size });
      notify('Model uploaded to the server.', 'success');
    } catch (err) {
      if (request === uploadRequest.current) notify(`Upload failed — local preview only. ${err.message}`, 'warning');
    } finally {
      if (request === uploadRequest.current) setUpload(null);
    }
    await preview;
  };

  // ----- material texture -----------------------------------------------------

  const handleTexture = async (file) => {
    try {
      await engine?.setTexture(file);
      setTextureName(file?.name ?? null);
      if (file) updateMaterial({ enabled: true });
    } catch {
      notify('Could not read that image.', 'error');
    }
  };

  // ----- hotspots -------------------------------------------------------------

  const hotspotCount = useRef(0);
  hotspotCount.current = settings.hotspots.length;

  const addHotspot = useCallback(
    (position) => {
      setPlacing(false);
      if (hotspotCount.current >= MAX_HOTSPOTS) {
        notify(`You can add up to ${MAX_HOTSPOTS} hotspots.`, 'warning');
        return;
      }
      const id = createId();
      setSettings((s) => ({
        ...s,
        hotspots: [...s.hotspots, { id, label: `Hotspot ${s.hotspots.length + 1}`, description: '', position }],
      }));
      setSelectedHotspotId(id);
      notify('Hotspot added — give it a label in the Hotspots panel.', 'success');
    },
    [notify],
  );

  const updateHotspot = (id, patch) =>
    setSettings((s) => ({ ...s, hotspots: s.hotspots.map((h) => (h.id === id ? { ...h, ...patch } : h)) }));

  const removeHotspot = (id) => {
    setSettings((s) => ({ ...s, hotspots: s.hotspots.filter((h) => h.id !== id) }));
    if (selectedHotspotId === id) setSelectedHotspotId(null);
  };

  const selectHotspot = useCallback((id) => setSelectedHotspotId((current) => (current === id ? null : id)), []);

  // ----- configurations -------------------------------------------------------

  const saveConfig = async (name) => {
    if (!engine) return false;
    if (model.source === 'local') notify('This model was not uploaded, so it will not be part of the saved configuration.', 'warning');

    const { backgroundColor, wireframe, environment, showEnvironmentBackground, autoRotate, material, hotspots } = settings;
    const payload = {
      name: (name.trim() || `${model.name} · ${new Date().toLocaleString()}`).slice(0, 100),
      backgroundColor,
      wireframe,
      environment,
      showEnvironmentBackground,
      autoRotate,
      material,
      camera: engine.getCameraState(),
      hotspots: hotspots.map(({ label, description, position }) => ({
        label: label.trim() || 'Untitled',
        description,
        position,
      })),
      modelId: model.id,
      modelUrl: model.id ? null : model.url,
    };

    try {
      const saved = await configs.save(payload);
      setActiveConfigId(saved.id);
      notify(`Saved “${saved.name}”.`, 'success');
      return true;
    } catch (err) {
      reportError(err);
      return false;
    }
  };

  const applyConfig = async (config) => {
    cancelPendingUpload();
    setPlacing(false);
    setSelectedHotspotId(null);
    setActiveConfigId(config.id);
    setSettings({
      name: config.name,
      backgroundColor: config.backgroundColor,
      wireframe: config.wireframe,
      environment: config.environment,
      showEnvironmentBackground: config.showEnvironmentBackground,
      autoRotate: config.autoRotate,
      material: { ...DEFAULT_SETTINGS.material, ...config.material },
      hotspots: config.hotspots,
    });

    if (config.modelUrl && config.modelUrl !== model.url) {
      setModel({
        name: config.model?.originalName ?? (config.modelUrl === SAMPLE.url ? SAMPLE.name : fileNameFromUrl(config.modelUrl)),
        url: config.modelUrl,
        id: config.model?.id ?? null,
        source: config.model ? 'remote' : config.modelUrl === SAMPLE.url ? 'sample' : 'external',
        size: config.model?.size ?? null,
      });
      const ok = await loadIntoViewer(config.modelUrl, `Loading “${config.name}”…`);
      if (!ok) return;
    } else if (!config.modelUrl) {
      notify('No model stored with this configuration — applied to the current model.', 'info');
    }

    if (config.camera) engine?.setCameraState(config.camera);
    notify(`Loaded “${config.name}”.`, 'success');
  };

  const deleteConfig = async (config) => {
    if (!window.confirm(`Delete “${config.name}”?`)) return;
    try {
      await configs.remove(config.id);
      if (activeConfigId === config.id) setActiveConfigId(null);
      notify('Configuration deleted.', 'success');
    } catch (err) {
      reportError(err);
    }
  };

  // ----- viewport tools -------------------------------------------------------

  const takeScreenshot = () => {
    if (!engine) return;
    const link = document.createElement('a');
    link.href = engine.screenshot();
    link.download = `${model.name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_')}-snapshot.png`;
    link.click();
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else viewportRef.current?.requestFullscreen?.();
  };

  useKeyboardShortcuts({
    w: () => updateSettings({ wireframe: !settings.wireframe }),
    a: () => updateSettings({ autoRotate: !settings.autoRotate }),
    r: () => engine?.resetCamera(),
    h: () => setPlacing((p) => !p),
    s: takeScreenshot,
    f: toggleFullscreen,
    escape: () => setPlacing(false),
  });

  const vibeIndex = useRef(0);

  const applyVibe = useCallback(
    (vibe) => {
      updateSettings({
        backgroundColor: vibe.backgroundColor,
        wireframe: vibe.wireframe,
        environment: vibe.environment,
        showEnvironmentBackground: vibe.showEnvironmentBackground,
        autoRotate: vibe.autoRotate,
      });
      notify(`${vibe.emoji} Switched to ${vibe.label}!`, 'info');
    },
    [notify, updateSettings],
  );

  const handleSurprise = useCallback(() => {
    vibeIndex.current = (vibeIndex.current + 1) % VIBE_PRESETS.length;
    applyVibe(VIBE_PRESETS[vibeIndex.current]);
  }, [applyVibe]);

  return (
    <div className="app">
      <Header apiStatus={apiStatus} onSurprise={handleSurprise} />
      <main className="layout">
        <aside className="panel" aria-label="Viewer controls">
          <ModelSection
            model={model}
            stats={modelStats}
            upload={upload}
            onFile={handleModelFile}
            onLoadSample={loadSample}
          />
          <SceneSection settings={settings} onChange={updateSettings} onApplyVibe={applyVibe} />
          <MaterialSection
            material={settings.material}
            textureName={textureName}
            onChange={updateMaterial}
            onTexture={handleTexture}
          />
          <HotspotSection
            hotspots={settings.hotspots}
            selectedId={selectedHotspotId}
            placing={placing}
            onTogglePlacing={() => setPlacing((p) => !p)}
            onSelect={setSelectedHotspotId}
            onUpdate={updateHotspot}
            onRemove={removeHotspot}
          />
          <ConfigSection
            apiOnline={apiOnline}
            configs={configs}
            activeId={activeConfigId}
            onSave={saveConfig}
            onLoad={applyConfig}
            onDelete={deleteConfig}
          />
        </aside>

        <Viewport
          ref={viewportRef}
          onEngineChange={setEngine}
          onPlaceHotspot={addHotspot}
          onHotspotSelect={selectHotspot}
          onFileDrop={handleModelFile}
          loading={loading}
          placing={placing}
          onResetCamera={() => engine?.resetCamera()}
          onCameraPreset={(preset) => engine?.setCameraPreset(preset)}
          onScreenshot={takeScreenshot}
          onFullscreen={toggleFullscreen}
        />
      </main>
      <Toasts toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}
