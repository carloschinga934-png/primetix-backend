import { Router } from 'express';

import * as authController from '../controllers/auth.controller.js';

import { apiLimiter } from '../middlewares/apiLimiter.js';
import { validateSchema } from '../middlewares/validate.js';

import {
  loginSchema,
} from '../validations/auth.validation.js';

const router = Router();

/**
 * POST /api/v1/auth/login
 */
router.post(
  '/login',
  apiLimiter,
  validateSchema(loginSchema),
  authController.login
);

export default router;