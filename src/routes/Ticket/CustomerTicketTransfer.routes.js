import express from 'express';

import {
  acceptTransfer,
  cancelTransfer,
  createTransfer,
  listReceivedTransfers,
  listSentTransfers,
} from '../../controllers/Ticket/TicketTransfer.controller.js';

import {
  validateOrigin,
} from '../../middlewares/validateOrigin.js';

import {
  apiLimiter,
} from '../../middlewares/apiLimiter.js';

import {
  internalApiAuth,
} from '../../middlewares/internalApiAuth.js';

const router = express.Router();

/* =========================================================
 * CUSTOMER TICKET TRANSFERS
 * ======================================================= */

/**
 * Crear transferencia de ticket.
 *
 * POST /api/v1/customer/ticket-transfers
 */
router.post(
  '/ticket-transfers',
  validateOrigin,
  apiLimiter,
  internalApiAuth,
  createTransfer
);

/**
 * Listar transferencias enviadas.
 *
 * GET /api/v1/customer/ticket-transfers/sent
 */
router.get(
  '/ticket-transfers/sent',
  validateOrigin,
  apiLimiter,
  internalApiAuth,
  listSentTransfers
);

/**
 * Listar transferencias recibidas.
 *
 * GET /api/v1/customer/ticket-transfers/received
 */
router.get(
  '/ticket-transfers/received',
  validateOrigin,
  apiLimiter,
  internalApiAuth,
  listReceivedTransfers
);

/**
 * Aceptar transferencia.
 *
 * POST /api/v1/customer/ticket-transfers/:transferId/accept
 */
router.post(
  '/ticket-transfers/:transferId/accept',
  validateOrigin,
  apiLimiter,
  internalApiAuth,
  acceptTransfer
);

/**
 * Cancelar transferencia.
 *
 * POST /api/v1/customer/ticket-transfers/:transferId/cancel
 */
router.post(
  '/ticket-transfers/:transferId/cancel',
  validateOrigin,
  apiLimiter,
  internalApiAuth,
  cancelTransfer
);

export default router;