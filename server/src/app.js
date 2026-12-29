import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env, isTest } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1); // correct protocol/host behind Render/Vercel proxies
  app.disable('x-powered-by');

  // Model files are fetched cross-origin by the WebGL client, so allow cross-origin resource loading.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
  app.use(cors({ origin: env.corsOrigins.includes('*') ? true : env.corsOrigins }));
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  if (!isTest) app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

  app.use('/api', apiRoutes);

  // Optional single-service deployment: serve the built SPA from the same origin.
  if (env.clientDist && fs.existsSync(env.clientDist)) {
    app.use(express.static(env.clientDist, { maxAge: '1h', index: false }));
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(env.clientDist, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
