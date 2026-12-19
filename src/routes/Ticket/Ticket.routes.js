import {
  Router,
} from 'express';

import * as ticketController
  from '../../controllers/Ticket/Ticket.controller.js';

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
 * ADMIN TICKETS
 * ======================================================= */

/**
 * GET /api/v1/admin/tickets/events
 *
 * Returns events available for
 * administrative ticket management.
 *
 * Permission:
 * tickets.read
 */
router.get(
  '/tickets/events',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'tickets',
    'read'
  ),
  ticketController
    .listAdminTicketEvents
);

/**
 * GET /api/v1/admin/tickets
 *
 * Optional query params:
 * - eventId
 * - status
 * - search
 *
 * Permission:
 * tickets.read
 */
router.get(
  '/tickets',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'tickets',
    'read'
  ),
  ticketController
    .listAdminTickets
);

/**
 * GET /api/v1/admin/tickets/:ticketId
 *
 * Returns one administrative
 * ticket by id.
 *
 * Permission:
 * tickets.read
 */
router.get(
  '/tickets/:ticketId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'tickets',
    'read'
  ),
  ticketController
    .getAdminTicketById
);

export default router;