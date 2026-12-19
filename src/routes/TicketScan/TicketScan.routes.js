import {
  Router,
} from 'express';

import * as ticketScanController
  from '../../controllers/TicketScan/TicketScan.controller.js';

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
 * TICKET SCANS
 * ======================================================= */

/**
 * POST /api/v1/admin/ticket-scans/validate
 *
 * Validates one QR code and registers
 * the scan attempt.
 *
 * Permission:
 * ticket_scans.create
 */
router.post(
  '/ticket-scans/validate',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'ticket_scans',
    'create'
  ),
  ticketScanController
    .validateTicketScan
);

/**
 * GET /api/v1/admin/ticket-scans/events
 *
 * Returns events and scan metrics
 * for the administrative screen.
 *
 * Permission:
 * ticket_scans.read
 */
router.get(
  '/ticket-scans/events',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'ticket_scans',
    'read'
  ),
  ticketScanController
    .listAdminTicketScanEvents
);

/**
 * GET /api/v1/admin/ticket-scans
 *
 * Optional filters:
 * - eventId
 * - result
 * - search
 *
 * Permission:
 * ticket_scans.read
 */
router.get(
  '/ticket-scans',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'ticket_scans',
    'read'
  ),
  ticketScanController
    .listAdminTicketScans
);

/**
 * GET /api/v1/admin/ticket-scans/:scanId
 *
 * Returns one scan record.
 *
 * Permission:
 * ticket_scans.read
 */
router.get(
  '/ticket-scans/:scanId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'ticket_scans',
    'read'
  ),
  ticketScanController
    .getAdminTicketScanById
);

export default router;