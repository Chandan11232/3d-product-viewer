import mongoose from 'mongoose';
import { ENVIRONMENTS, HEX_COLOR } from '../constants.js';

const vec3 = {
  type: [Number],
  validate: {
    validator: (value) => value.length === 3 && value.every(Number.isFinite),
    message: 'must be an array of 3 finite numbers',
  },
};

const hotspotSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  position: vec3,
});

const viewerSettingSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 100, default: 'Untitled configuration' },

    // --- Required by the brief -------------------------------------------------
    backgroundColor: { type: String, required: true, match: HEX_COLOR },
    wireframe: { type: Boolean, required: true, default: false },
    // `timestamp` is exposed from `createdAt` (see timestamps option below)

    // --- Extended viewer state (bonus features) --------------------------------
    environment: { type: String, enum: ENVIRONMENTS, default: 'room' },
    showEnvironmentBackground: { type: Boolean, default: false },
    autoRotate: { type: Boolean, default: false },
    material: {
      enabled: { type: Boolean, default: false },
      color: { type: String, match: HEX_COLOR, default: '#c8c8c8' },
      metalness: { type: Number, min: 0, max: 1, default: 0.1 },
      roughness: { type: Number, min: 0, max: 1, default: 0.5 },
    },
    camera: {
      position: { ...vec3, default: undefined },
      target: { ...vec3, default: undefined },
    },
    hotspots: { type: [hotspotSchema], default: [] },

    // --- Model reference: an uploaded model OR an external/sample URL ----------
    model: { type: mongoose.Schema.Types.ObjectId, ref: 'Model3D', default: null },
    modelUrl: { type: String, trim: true, maxlength: 2048, default: null },
  },
  { timestamps: true },
);

viewerSettingSchema.index({ createdAt: -1 });

export const ViewerSetting = mongoose.model('ViewerSetting', viewerSettingSchema);
