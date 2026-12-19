import { Router } from 'express';

import * as statsController from '../../controllers/Stats/Stats.controller.js';

const router = Router();

/**
 * GET /api/public/stats
 * Returns public landing statistics.
 */
router.get(
  '/stats',
  statsController.getPublicStats
);

export default router;