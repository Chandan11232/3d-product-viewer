import { modelFilePath } from './services/model.service.js';
import { publicUrl } from './utils/publicUrl.js';

/** Converts documents to the public API shape (no internal fields like storageKey/__v). */
export function serializeModel(doc, req) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    originalName: doc.originalName,
    format: doc.format,
    size: doc.size,
    url: publicUrl(req, modelFilePath(doc._id)),
    createdAt: doc.createdAt,
  };
}

export function serializeSettings(doc, req) {
  const model = doc.model && doc.model._id ? serializeModel(doc.model, req) : null;
  const hasCamera = doc.camera?.position?.length === 3 && doc.camera?.target?.length === 3;

  return {
    id: doc._id.toString(),
    name: doc.name,
    backgroundColor: doc.backgroundColor,
    wireframe: doc.wireframe,
    environment: doc.environment,
    showEnvironmentBackground: doc.showEnvironmentBackground,
    autoRotate: doc.autoRotate,
    material: {
      enabled: doc.material?.enabled ?? false,
      color: doc.material?.color,
      metalness: doc.material?.metalness,
      roughness: doc.material?.roughness,
    },
    camera: hasCamera ? { position: [...doc.camera.position], target: [...doc.camera.target] } : null,
    hotspots: (doc.hotspots ?? []).map((h) => ({
      id: h._id.toString(),
      label: h.label,
      description: h.description,
      position: [...h.position],
    })),
    model,
    modelUrl: model ? model.url : doc.modelUrl,
    timestamp: doc.createdAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}
