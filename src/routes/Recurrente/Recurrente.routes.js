import express, {
  Router,
} from 'express';

import {
  webhook,
} from '../../controllers/Recurrente/Recurrente.controller.js';

const router =
  Router();

/**
 * IMPORTANT:
 *
 * Recurrente signs the exact bytes of the body.
 * Do NOT put express.json() before this handler.
 */
router.post(
  '/recurrente',

  express.raw({
    type:
      'application/json',

    limit:
      '1mb',
  }),

  webhook
);

export default router;