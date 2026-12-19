import {
  Router,
} from 'express';

import * as reportController
  from '../../controllers/Report/Report.controller.js';

import {
  auth,
} from '../../middlewares/auth.js';

import {
  requirePermission,
} from '../../middlewares/permissions.js';

import {
  apiLimiter,
} from '../../middlewares/apiLimiter.js';

import {
  validateOrigin,
} from '../../middlewares/validateOrigin.js';

const router =
  Router();

/* =========================================================
 * ADMIN REPORTS
 * ======================================================= */

/**
 * GET /api/v1/admin/reports
 *
 * Returns the complete administrative
 * report dashboard dataset.
 *
 * Optional query params:
 *
 * - eventId
 * - dateFrom
 * - dateTo
 *
 * Permission:
 *
 * reports.read
 */
router.get(
  '/reports',

  validateOrigin,

  apiLimiter,

  auth,

  requirePermission(
    'reports',
    'read'
  ),

  reportController
    .getAdminReports
);

export default router;