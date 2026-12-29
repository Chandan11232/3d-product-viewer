import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

/** Stores model files on the local filesystem (default driver, as required by the brief). */
export function createLocalStorage(directory) {
  fs.mkdirSync(directory, { recursive: true });

  const resolve = (key) => {
    // Keys are generated server-side, but guard against path traversal anyway.
    const filePath = path.resolve(directory, path.basename(key));
    return filePath;
  };

  return {
    name: 'local',

    async save({ buffer, fileName }) {
      await fsp.writeFile(resolve(fileName), buffer);
      return { key: fileName };
    },

    createReadStream(key) {
      return fs.createReadStream(resolve(key));
    },

    async remove(key) {
      await fsp.rm(resolve(key), { force: true });
    },
  };
}
