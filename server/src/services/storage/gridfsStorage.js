import mongoose from 'mongoose';

/**
 * Stores model files inside MongoDB GridFS. Useful on hosts with an ephemeral
 * filesystem (Render free tier, containers) where local uploads would be lost on restart.
 */
export function createGridFsStorage() {
  const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'models' });

  return {
    name: 'gridfs',

    save({ buffer, fileName, mimeType }) {
      return new Promise((resolve, reject) => {
        const stream = bucket().openUploadStream(fileName, { metadata: { contentType: mimeType } });
        stream.once('error', reject);
        stream.once('finish', () => resolve({ key: stream.id.toString() }));
        stream.end(buffer);
      });
    },

    createReadStream(key) {
      return bucket().openDownloadStream(new mongoose.Types.ObjectId(key));
    },

    async remove(key) {
      try {
        await bucket().delete(new mongoose.Types.ObjectId(key));
      } catch {
        /* already gone */
      }
    },
  };
}
