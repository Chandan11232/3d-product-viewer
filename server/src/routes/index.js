import { Router } from 'express';
import { env } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';
import modelRoutes from './model.routes.js';
import settingsRoutes from './settings.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const db = isDatabaseConnected() ? 'connected' : 'disconnected';
  res.status(db === 'connected' ? 200 : 503).json({
    status: db === 'connected' ? 'ok' : 'degraded',
    db,
    storage: env.storageDriver,
    uptime: Math.round(process.uptime()),
  });
});

router.use('/models', modelRoutes);
router.use('/settings', settingsRoutes);

export default router;
