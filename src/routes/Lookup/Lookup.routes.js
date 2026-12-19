import { Router } from 'express';

import * as lookupController from '../../controllers/Lookup/Lookup.controller.js';

import { validateLookupType } from '../../middlewares/validateLookupType.js';

const router = Router();

/**
 * GET /api/v1/lookups/:type
 * Returns a public lookup by type.
 */
router.get(
  '/lookups/:type',
  validateLookupType,
  lookupController.getLookup
);

export default router;