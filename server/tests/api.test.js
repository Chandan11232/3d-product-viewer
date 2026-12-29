/**
 * Integration tests for the REST API. Requires a reachable MongoDB
 * (defaults to a throwaway local database: viewer3d_test).
 *   npm test
 */
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST ?? 'mongodb://127.0.0.1:27017/viewer3d_test';
process.env.UPLOAD_DIR = path.join(os.tmpdir(), `viewer3d-test-${Date.now()}`);

const { default: request } = await import('supertest');
const { default: mongoose } = await import('mongoose');
const { createApp } = await import('../src/app.js');
const { connectDatabase } = await import('../src/config/db.js');

/** Builds a minimal but valid binary glTF (header + JSON chunk). */
function makeGlb() {
  let json = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, scenes: [{ nodes: [] }], scene: 0 }));
  const pad = (4 - (json.length % 4)) % 4;
  json = Buffer.concat([json, Buffer.alloc(pad, 0x20)]);
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + json.length, 8);
  const chunkHeader = Buffer.alloc(8);
  chunkHeader.writeUInt32LE(json.length, 0);
  chunkHeader.writeUInt32LE(0x4e4f534a, 4); // "JSON"
  return Buffer.concat([header, chunkHeader, json]);
}

const validSettings = {
  name: 'Test config',
  backgroundColor: '#112233',
  wireframe: true,
  environment: 'studio',
  material: { enabled: true, color: '#ff0000', metalness: 0.5, roughness: 0.2 },
  camera: { position: [1, 2, 3], target: [0, 0, 0] },
  hotspots: [{ label: 'Seat', description: 'Velvet cushion', position: [0, 0.5, 0] }],
};

let app;

before(async () => {
  await connectDatabase(process.env.MONGODB_URI);
  await mongoose.connection.dropDatabase();
  app = createApp();
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('health', () => {
  test('GET /api/health reports database status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.db, 'connected');
  });

  test('unknown routes return a JSON 404', async () => {
    const res = await request(app).get('/api/nope').expect(404);
    assert.match(res.body.error.message, /not found/i);
  });
});

describe('models API', () => {
  let uploaded;

  test('uploads a .glb and returns a file URL', async () => {
    const res = await request(app)
      .post('/api/models')
      .attach('model', makeGlb(), 'chair.glb')
      .expect(201);
    uploaded = res.body.data;
    assert.equal(uploaded.format, 'glb');
    assert.equal(uploaded.originalName, 'chair.glb');
    assert.match(uploaded.url, /\/api\/models\/[a-f\d]{24}\/file$/);
  });

  test('serves the uploaded file bytes', async () => {
    const filePath = new URL(uploaded.url).pathname;
    const res = await request(app)
      .get(filePath)
      .buffer(true)
      .parse((response, done) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => done(null, Buffer.concat(chunks)));
      })
      .expect(200);
    assert.equal(res.headers['content-type'], 'model/gltf-binary');
    assert.equal(res.body.subarray(0, 4).toString('ascii'), 'glTF');
  });

  test('rejects non-glTF extensions with 400', async () => {
    const res = await request(app).post('/api/models').attach('model', Buffer.from('hello'), 'notes.txt').expect(400);
    assert.match(res.body.error.message, /glb/);
  });

  test('rejects a fake .glb (bad magic bytes) with 422', async () => {
    await request(app).post('/api/models').attach('model', Buffer.from('not really a glb file'), 'fake.glb').expect(422);
  });

  test('rejects a .gltf with external buffers with 422', async () => {
    const gltf = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'scene.bin', byteLength: 4 }] }));
    const res = await request(app).post('/api/models').attach('model', gltf, 'scene.gltf').expect(422);
    assert.deepEqual(res.body.error.details.externalRefs, ['scene.bin']);
  });

  test('settings can reference an uploaded model', async () => {
    const res = await request(app)
      .post('/api/settings')
      .send({ ...validSettings, modelId: uploaded.id })
      .expect(201);
    assert.equal(res.body.data.model.id, uploaded.id);
    // supertest binds a new ephemeral port per request, so compare paths rather than full URLs
    assert.equal(new URL(res.body.data.modelUrl).pathname, new URL(uploaded.url).pathname);
  });
});

describe('settings API', () => {
  let created;

  test('saves viewer settings with a timestamp', async () => {
    const res = await request(app).post('/api/settings').send(validSettings).expect(201);
    created = res.body.data;
    assert.equal(created.backgroundColor, '#112233');
    assert.equal(created.wireframe, true);
    assert.ok(Date.parse(created.timestamp));
    assert.equal(created.hotspots[0].label, 'Seat');
  });

  test('validates input and reports field errors', async () => {
    const res = await request(app)
      .post('/api/settings')
      .send({ backgroundColor: 'red', wireframe: 'yes' })
      .expect(400);
    const fields = res.body.error.details.map((d) => d.field);
    assert.ok(fields.includes('backgroundColor'));
    assert.ok(fields.includes('wireframe'));
  });

  test('rejects a modelId that does not exist', async () => {
    await request(app)
      .post('/api/settings')
      .send({ ...validSettings, modelId: new mongoose.Types.ObjectId().toString() })
      .expect(400);
  });

  test('fetches the latest settings', async () => {
    const res = await request(app).get('/api/settings/latest').expect(200);
    assert.equal(res.body.data.id, created.id);
  });

  test('fetches settings by id', async () => {
    const res = await request(app).get(`/api/settings/${created.id}`).expect(200);
    assert.deepEqual(res.body.data.camera, validSettings.camera);
  });

  test('lists settings newest first with pagination meta', async () => {
    const res = await request(app).get('/api/settings?limit=1').expect(200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].id, created.id);
    assert.ok(res.body.meta.total >= 2);
  });

  test('updates settings', async () => {
    const res = await request(app)
      .put(`/api/settings/${created.id}`)
      .send({ ...validSettings, backgroundColor: '#ffffff', wireframe: false })
      .expect(200);
    assert.equal(res.body.data.backgroundColor, '#ffffff');
  });

  test('returns 400 for malformed ids and 404 for unknown ids', async () => {
    await request(app).get('/api/settings/not-an-id').expect(400);
    await request(app).get(`/api/settings/${new mongoose.Types.ObjectId()}`).expect(404);
  });

  test('deletes settings', async () => {
    await request(app).delete(`/api/settings/${created.id}`).expect(204);
    await request(app).get(`/api/settings/${created.id}`).expect(404);
  });
});
