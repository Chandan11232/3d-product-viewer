import { Router } from 'express';
import * as controller from '../controllers/settings.controller.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { idParams, listQuery, settingsBody } from '../validation/schemas.js';

const router = Router();

router.get('/', validate(listQuery, 'query'), asyncHandler(controller.listSettings));
router.post('/', validate(settingsBody), asyncHandler(controller.createSettings));
router.get('/latest', asyncHandler(controller.getLatestSettings));
router.get('/:id', validate(idParams, 'params'), asyncHandler(controller.getSettings));
router.put('/:id', validate(idParams, 'params'), validate(settingsBody), asyncHandler(controller.updateSettings));
router.delete('/:id', validate(idParams, 'params'), asyncHandler(controller.deleteSettings));

export default router;
