import { forwardRef, useEffect, useRef, useState } from 'react';
import { ViewerEngine } from '../three/ViewerEngine.js';
import { Icon } from './ui/Icon.jsx';

/**
 * Hosts the WebGL canvas. Creates the ViewerEngine on mount, disposes it on unmount,
 * and renders overlays (loading, drop target, toolbar, control hints).
 */
export const Viewport = forwardRef(function Viewport(
  { onEngineChange, onPlaceHotspot, onHotspotSelect, onFileDrop, loading, placing, onResetCamera, onScreenshot, onFullscreen },
  ref,
) {
  const containerRef = useRef(null);
  const callbacks = useRef({});
  callbacks.current = { onPlaceHotspot, onHotspotSelect };
  const [webglError, setWebglError] = useState(null);
  const [dragging, setDragging] = useState(false);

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
          <Icon name="upload" size={32} />
          <p>Drop a .glb / .gltf file to load it</p>
        </div>
      )}

      {placing && <div className="viewport__banner">Click on the model to place a hotspot · Esc to cancel</div>}

      <div className="viewport__toolbar" role="toolbar" aria-label="Viewport tools">
        <button type="button" className="icon-btn" onClick={onResetCamera} title="Reset view (R)">
          <Icon name="home" />
        </button>
        <button type="button" className="icon-btn" onClick={onScreenshot} title="Download screenshot (S)">
          <Icon name="camera" />
        </button>
        <button type="button" className="icon-btn" onClick={onFullscreen} title="Fullscreen (F)">
          <Icon name="expand" />
        </button>
      </div>

      <div className="viewport__hint">
        <span><b>Rotate</b> left-drag</span>
        <span><b>Zoom</b> scroll / pinch</span>
        <span><b>Pan</b> right-drag / two fingers</span>
      </div>
    </section>
  );
});
