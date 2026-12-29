import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as controller from '../controllers/model.controller.js';
import { uploadModelFile } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { idParams } from '../validation/schemas.js';

const router = Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { message: 'Too many uploads, please try again later.' } },
});

router.get('/', asyncHandler(controller.listModels));
router.post('/', uploadLimiter, uploadModelFile, asyncHandler(controller.uploadModel));
router.get('/:id', validate(idParams, 'params'), asyncHandler(controller.getModel));
router.get('/:id/file', validate(idParams, 'params'), asyncHandler(controller.streamModelFile));
router.delete('/:id', validate(idParams, 'params'), asyncHandler(controller.removeModel));

export default router;
