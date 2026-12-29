import path from 'node:path';
import mongoose from 'mongoose';
import { MIME_TYPES } from '../constants.js';
import { Model3D } from '../models/Model3D.js';
import { ViewerSetting } from '../models/ViewerSetting.js';
import { ApiError } from '../utils/ApiError.js';
import { inspectGltf } from '../utils/gltfInspector.js';
import { getStorage } from './storage/index.js';

export const modelFilePath = (id) => `/api/models/${id}/file`;

/** Validates, persists and records an uploaded glTF/GLB file. */
export async function createModelFromUpload(file) {
  if (!file) throw ApiError.badRequest('No file uploaded. Send a .glb/.gltf file in the "model" form field.');

  const format = path.extname(file.originalname).slice(1).toLowerCase();
  inspectGltf(file.buffer, format);

  const storage = getStorage();
  const id = new mongoose.Types.ObjectId();
  const fileName = `${id}.${format}`;
  const { key } = await storage.save({ buffer: file.buffer, fileName, mimeType: MIME_TYPES[format] });

  try {
    return await Model3D.create({
      _id: id,
      originalName: file.originalname,
      format,
      mimeType: MIME_TYPES[format],
      size: file.size,
      storage: storage.name,
      storageKey: key,
    });
  } catch (err) {
    await storage.remove(key); // don't leave orphaned files behind
    throw err;
  }
}

export async function findModelOrThrow(id) {
  const model = await Model3D.findById(id);
  if (!model) throw ApiError.notFound('Model not found');
  return model;
}

export async function deleteModel(id) {
  const model = await findModelOrThrow(id);
  await getStorage().remove(model.storageKey);
  await model.deleteOne();
  await ViewerSetting.updateMany({ model: model._id }, { $set: { model: null } });
}
