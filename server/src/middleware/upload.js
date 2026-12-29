import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { MODEL_FORMATS } from '../constants.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Multer keeps the file in memory so its content can be validated (magic bytes / JSON)
 * *before* anything is persisted. The storage driver then writes it to disk or GridFS.
 */
export const uploadModelFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).slice(1).toLowerCase();
    if (!MODEL_FORMATS.includes(ext)) {
      return cb(ApiError.badRequest('Only .glb and .gltf files are accepted.'));
    }
    return cb(null, true);
  },
}).single('model');
