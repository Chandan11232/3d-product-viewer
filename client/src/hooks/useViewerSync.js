import { useEffect } from 'react';
import { ENVIRONMENTS } from '../constants.js';

/**
 * One-way binding: React settings state -> imperative ViewerEngine calls.
 * Each effect is scoped to the setting it mirrors, so only changed values touch the scene.
 */
export function useViewerSync(engine, settings, selectedHotspotId, onError) {
  const { backgroundColor, wireframe, environment, showEnvironmentBackground, autoRotate, material, hotspots } = settings;

  useEffect(() => engine?.setBackgroundColor(backgroundColor), [engine, backgroundColor]);
  useEffect(() => engine?.setWireframe(wireframe), [engine, wireframe]);
  useEffect(() => engine?.setAutoRotate(autoRotate), [engine, autoRotate]);
  useEffect(() => engine?.setShowEnvironmentBackground(showEnvironmentBackground), [engine, showEnvironmentBackground]);

  useEffect(() => {
    if (!engine) return;
    const preset = ENVIRONMENTS.find((env) => env.id === environment);
    engine.setEnvironment(environment, preset?.url).catch(onError);
  }, [engine, environment, onError]);

  useEffect(() => {
    engine?.setMaterialOverride(material);
  }, [engine, material]);

  useEffect(() => {
    engine?.setHotspots(hotspots, selectedHotspotId);
  }, [engine, hotspots, selectedHotspotId]);
}
