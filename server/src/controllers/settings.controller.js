import { Model3D } from '../models/Model3D.js';
import { ViewerSetting } from '../models/ViewerSetting.js';
import { serializeSettings } from '../serializers.js';
import { ApiError } from '../utils/ApiError.js';

/** Maps the validated request body onto the document shape. */
async function toDocument(body) {
  const { modelId, ...rest } = body;
  if (modelId) {
    const exists = await Model3D.exists({ _id: modelId });
    if (!exists) throw ApiError.badRequest('Validation failed', [{ field: 'modelId', message: 'model does not exist' }]);
  }
  return { ...rest, model: modelId ?? null, modelUrl: modelId ? null : (rest.modelUrl ?? null) };
}

async function findSettingsOrThrow(id) {
  const settings = await ViewerSetting.findById(id).populate('model');
  if (!settings) throw ApiError.notFound('Viewer settings not found');
  return settings;
}

/** POST /api/settings */
export async function createSettings(req, res) {
  const created = await ViewerSetting.create(await toDocument(req.valid.body));
  await created.populate('model');
  res.status(201).location(`/api/settings/${created._id}`).json({ data: serializeSettings(created, req) });
}

/** GET /api/settings?page=&limit= */
export async function listSettings(req, res) {
  const { page, limit } = req.valid.query;
  const [items, total] = await Promise.all([
    ViewerSetting.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('model'),
    ViewerSetting.countDocuments(),
  ]);
  res.json({
    data: items.map((s) => serializeSettings(s, req)),
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

/** GET /api/settings/latest */
export async function getLatestSettings(req, res) {
  const latest = await ViewerSetting.findOne().sort({ createdAt: -1 }).populate('model');
  if (!latest) throw ApiError.notFound('No viewer settings saved yet');
  res.json({ data: serializeSettings(latest, req) });
}

/** GET /api/settings/:id */
export async function getSettings(req, res) {
  const settings = await findSettingsOrThrow(req.valid.params.id);
  res.json({ data: serializeSettings(settings, req) });
}

/** PUT /api/settings/:id  (full replacement of the configurable fields) */
export async function updateSettings(req, res) {
  const settings = await findSettingsOrThrow(req.valid.params.id);
  settings.set(await toDocument(req.valid.body));
  await settings.save();
  await settings.populate('model');
  res.json({ data: serializeSettings(settings, req) });
}

/** DELETE /api/settings/:id */
export async function deleteSettings(req, res) {
  const deleted = await ViewerSetting.findByIdAndDelete(req.valid.params.id);
  if (!deleted) throw ApiError.notFound('Viewer settings not found');
  res.status(204).end();
}
