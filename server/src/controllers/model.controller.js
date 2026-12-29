import { Model3D } from '../models/Model3D.js';
import { serializeModel } from '../serializers.js';
import { createModelFromUpload, deleteModel, findModelOrThrow } from '../services/model.service.js';
import { getStorage } from '../services/storage/index.js';
import { ApiError } from '../utils/ApiError.js';

/** POST /api/models  (multipart/form-data, field "model") */
export async function uploadModel(req, res) {
  const model = await createModelFromUpload(req.file);
  res.status(201).location(`/api/models/${model._id}`).json({ data: serializeModel(model, req) });
}

/** GET /api/models */
export async function listModels(req, res) {
  const models = await Model3D.find().sort({ createdAt: -1 }).limit(50);
  res.json({ data: models.map((m) => serializeModel(m, req)) });
}

/** GET /api/models/:id */
export async function getModel(req, res) {
  const model = await findModelOrThrow(req.valid.params.id);
  res.json({ data: serializeModel(model, req) });
}

/** GET /api/models/:id/file  -> streams the binary from whichever storage driver holds it */
export async function streamModelFile(req, res, next) {
  const model = await findModelOrThrow(req.valid.params.id);

  res.set({
    'Content-Type': model.mimeType,
    'Content-Length': model.size,
    'Content-Disposition': `inline; filename="${encodeURIComponent(model.originalName)}"`,
    'Cache-Control': 'public, max-age=31536000, immutable', // files are immutable (new upload = new id)
  });

  getStorage()
    .createReadStream(model.storageKey)
    .once('error', () => next(ApiError.notFound('Model file is missing from storage')))
    .pipe(res);
}

/** DELETE /api/models/:id */
export async function removeModel(req, res) {
  await deleteModel(req.valid.params.id);
  res.status(204).end();
}
