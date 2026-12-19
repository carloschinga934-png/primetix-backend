import {
  Router,
} from 'express';

import * as dashboardController
  from '../../controllers/Dashboard/Dashboard.controller.js';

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
 * ADMIN DASHBOARD
 * ======================================================= */

/**
 * GET /api/v1/admin/dashboard/metrics
 *
 * Returns administrative dashboard metrics:
 *
 * - Event counters
 * - Paid orders
 * - Sales totals
 * - Ticket counters
 * - Recent paid sales
 *
 * Permission:
 *
 * dashboard.read
 */
router.get(
  '/dashboard/metrics',

  validateOrigin,

  apiLimiter,

  auth,

  requirePermission(
    'dashboard',
    'read'
  ),

  dashboardController
    .getAdminDashboardMetrics
);

export default router;