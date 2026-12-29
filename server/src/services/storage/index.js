import { env } from '../../config/env.js';
import { createGridFsStorage } from './gridfsStorage.js';
import { createLocalStorage } from './localStorage.js';

/**
 * Storage driver interface:
 *   save({ buffer, fileName, mimeType }) -> Promise<{ key }>
 *   createReadStream(key)                -> Readable
 *   remove(key)                          -> Promise<void>
 * Swapping to S3 later only requires a new driver implementing the same three methods.
 */
let storage;

export function getStorage() {
  if (!storage) {
    storage = env.storageDriver === 'gridfs' ? createGridFsStorage() : createLocalStorage(env.uploadDir);
  }
  return storage;
}
