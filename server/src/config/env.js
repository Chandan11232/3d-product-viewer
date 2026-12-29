import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const list = (value) =>
  (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const storageDriver = (process.env.STORAGE_DRIVER ?? 'local').toLowerCase();
if (!['local', 'gridfs'].includes(storageDriver)) {
  throw new Error(`Invalid STORAGE_DRIVER "${storageDriver}". Use "local" or "gridfs".`);
}

/**
 * Centralised, validated runtime configuration.
 * Every other module reads config from here instead of process.env directly.
 */
export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/viewer3d',
  corsOrigins: list(process.env.CORS_ORIGIN ?? '*'),
  /** Absolute base URL used to build file URLs, e.g. https://api.example.com. Falls back to the request host. */
  publicBaseUrl: process.env.PUBLIC_BASE_URL ? process.env.PUBLIC_BASE_URL.replace(/\/+$/, '') : null,
  storageDriver,
  uploadDir: path.resolve(serverRoot, process.env.UPLOAD_DIR ?? 'uploads'),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB ?? 50) * 1024 * 1024,
  /** When set, the API also serves the built React app (single-service deployment). */
  clientDist: process.env.SERVE_CLIENT === 'true' ? path.resolve(serverRoot, '../client/dist') : null,
});

export const isTest = env.nodeEnv === 'test';
