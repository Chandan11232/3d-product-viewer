import { forwardRef, useEffect, useRef, useState } from 'react';
import { CAMERA_PRESETS } from '../constants.js';
import { ViewerEngine } from '../three/ViewerEngine.js';
import { Icon } from './ui/Icon.jsx';

/**
 * Hosts the WebGL canvas. Creates the ViewerEngine on mount, disposes it on unmount,
 * and renders overlays (loading, drop target, camera pills, toolbar, control hints).
 */
export const Viewport = forwardRef(function Viewport(
  {
    onEngineChange,
    onPlaceHotspot,
    onHotspotSelect,
    onFileDrop,
    loading,
    placing,
    onResetCamera,
    onCameraPreset,
    onScreenshot,
    onFullscreen,
  },
  ref,
) {
  const containerRef = useRef(null);
  const callbacks = useRef({});
  callbacks.current = { onPlaceHotspot, onHotspotSelect };
  const [webglError, setWebglError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [activeCam, setActiveCam] = useState('iso');

  useEffect(() => {
    let engine;
    try {
      engine = new ViewerEngine(containerRef.current, {
        onPlaceHotspot: (position) => callbacks.current.onPlaceHotspot?.(position),
        onHotspotSelect: (id) => callbacks.current.onHotspotSelect?.(id),
      });
    } catch (err) {
      setWebglError(err.message || 'WebGL is not available in this browser.');
      return undefined;
    }
    onEngineChange(engine);
    return () => {
      onEngineChange(null);
      engine.dispose();
    };
  }, [onEngineChange]);

  const dragProps = {
    onDragOver: (event) => {
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
    },
    onDrop: (event) => {
      event.preventDefault();
      setDragging(false);
      const file = event.dataTransfer.files?.[0];
      if (file) onFileDrop(file);
    },
  };

  return (
    <section className="viewport" ref={ref} aria-label="3D viewport" {...dragProps}>
      <div className="viewport__canvas" ref={containerRef} />

      {webglError && (
        <div className="viewport__overlay">
          <Icon name="alert" size={28} />
          <p>{webglError}</p>
        </div>
      )}

      {loading && (
        <div className="viewport__overlay viewport__overlay--loading">
          <div className="spinner" />
          <p>{loading.label}</p>
          {loading.progress != null && (
            <div className="progress" aria-label="Loading progress">
              <span style={{ width: `${Math.round(loading.progress * 100)}%` }} />
            </div>
          )}
        </div>
      )}

      {dragging && (
        <div className="viewport__overlay viewport__overlay--drop">
          <Icon name="upload" size={34} />
          <p>Drop your .glb / .gltf right here!</p>
        </div>
      )}

      {placing && <div className="viewport__banner">Click anywhere on the 3D model to pin a hotspot · Esc to cancel</div>}

      <div className="viewport__toolbar" role="toolbar" aria-label="Viewport tools">
        <button
          type="button"
          className="icon-btn"
          onClick={() => {
            setActiveCam('iso');
            onResetCamera();
          }}
          title="Reset view (R)"
        >
          <Icon name="home" />
        </button>
        <button type="button" className="icon-btn" onClick={onScreenshot} title="Download snapshot (S)">
          <Icon name="camera" />
        </button>
        <button type="button" className="icon-btn" onClick={onFullscreen} title="Fullscreen (F)">
          <Icon name="expand" />
        </button>
      </div>

      <div className="viewport__dock">
        <div className="cam-pills" role="group" aria-label="Quick camera angles">
          {CAMERA_PRESETS.map((cam) => (
            <button
              key={cam.id}
              type="button"
              className={`cam-pill ${activeCam === cam.id ? 'is-active' : ''}`}
              onClick={() => {
                setActiveCam(cam.id);
                onCameraPreset(cam.id);
              }}
            >
              {cam.label}
            </button>
          ))}
        </div>

        <div className="viewport__hint">
          <span><b>Orbit</b> drag</span>
          <span><b>Zoom</b> scroll</span>
          <span><b>Pan</b> right-drag</span>
        </div>
      </div>
    </section>
  );
});
