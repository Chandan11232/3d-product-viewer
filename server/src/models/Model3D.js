import mongoose from 'mongoose';
import { MODEL_FORMATS } from '../constants.js';

const model3DSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    format: { type: String, enum: MODEL_FORMATS, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
    /** Which storage driver holds the bytes ("local" disk or MongoDB "gridfs"). */
    storage: { type: String, enum: ['local', 'gridfs'], required: true },
    /** Driver-specific key: a filename for local storage, a GridFS file id for gridfs. */
    storageKey: { type: String, required: true },
  },
  { timestamps: true },
);

model3DSchema.index({ createdAt: -1 });

export const Model3D = mongoose.model('Model3D', model3DSchema);
