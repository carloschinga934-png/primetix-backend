import { Router } from 'express';

import * as salesController
  from '../../controllers/Sales/Sales.controller.js';

import { auth }
  from '../../middlewares/auth.js';

import { requirePermission }
  from '../../middlewares/permissions.js';

import { apiLimiter }
  from '../../middlewares/apiLimiter.js';

import { validateOrigin }
  from '../../middlewares/validateOrigin.js';

const router = Router();

/* =========================================================
 * ADMIN SALES
 * ======================================================= */

/**
 * GET /api/v1/admin/sales/events
 *
 * Returns events available for the
 * administrative sales screen.
 *
 * Permission:
 * sales.read
 */
router.get(
  '/sales/events',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'sales',
    'read'
  ),
  salesController.listAdminSalesEvents
);

/**
 * GET /api/v1/admin/sales
 *
 * Optional query params:
 * - eventId
 * - status
 * - search
 *
 * Permission:
 * sales.read
 */
router.get(
  '/sales',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'sales',
    'read'
  ),
  salesController.listAdminSales
);

/**
 * GET /api/v1/admin/sales/:saleId
 *
 * Returns one sale with:
 * - customer metadata
 * - order items
 * - tickets
 * - payment information
 *
 * Permission:
 * sales.read
 */
router.get(
  '/sales/:saleId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'sales',
    'read'
  ),
  salesController.getAdminSaleById
);

/**
 * PATCH /api/v1/admin/sales/:saleId/cancel
 *
 * Cancels an administrative sale
 * and revokes its active tickets.
 *
 * This is treated as an UPDATE operation,
 * because the existing sale changes state.
 *
 * Permission:
 * sales.update
 */
router.patch(
  '/sales/:saleId/cancel',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'sales',
    'update'
  ),
  salesController.cancelAdminSale
);

export default router;