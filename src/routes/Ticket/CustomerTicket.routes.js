import {
  Router,
} from 'express';

import * as ticketController
  from '../../controllers/Ticket/Ticket.controller.js';

import {
  apiLimiter,
} from '../../middlewares/apiLimiter.js';

import {
  validateOrigin,
} from '../../middlewares/validateOrigin.js';

import {
  internalApiAuth,
} from '../../middlewares/internalApiAuth.js';

const router =
  Router();

/* =========================================================
 * CUSTOMER TICKETS
 * ======================================================= */

/**
 * GET /api/v1/customer/tickets
 *
 * Server-to-server endpoint.
 *
 * Required headers:
 *
 * x-primetix-internal-key
 * x-auth0-subject
 *
 * CustomerId is never accepted
 * from the browser.
 */
router.get(
  '/tickets',
  validateOrigin,
  apiLimiter,
  internalApiAuth,
  ticketController
    .listCustomerTickets
);

/* =========================================================
 * CUSTOMER DYNAMIC QR
 * ======================================================= */

/**
 * GET /api/v1/customer/tickets/:ticketId/dynamic-qr
 *
 * Returns a signed temporary QR token
 * for a ticket owned by the
 * authenticated customer.
 *
 * The QR expires every 10 seconds.
 *
 * Required headers:
 *
 * x-primetix-internal-key
 * x-auth0-subject
 */
router.get(
  '/tickets/:ticketId/dynamic-qr',
  validateOrigin,
  apiLimiter,
  internalApiAuth,
  ticketController
    .getCustomerDynamicQr
);

export default router;