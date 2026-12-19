import { Router } from 'express';

import * as checkoutController from '../../controllers/Checkout/Checkout.controller.js';

import {
  validateSchema,
} from '../../middlewares/validate.js';

import {
  createOrderSchema,

  attachCustomerParamsSchema,
  attachCustomerSchema,

  confirmOrderParamsSchema,
  confirmOrderSchema,

  cancelOrderParamsSchema,
} from '../../validations/Checkout.validation.js';

const router =
  Router();

/**
 * POST /api/public/checkout/orders
 *
 * Creates a pending order with
 * server-side pricing.
 *
 * Nothing is charged here.
 *
 * Customer is optional at this stage.
 *
 * The pending order reserves inventory
 * until:
 *
 * - payment succeeds
 * - the order is cancelled
 * - the reservation expires
 */
router.post(
  '/checkout/orders',

  validateSchema(
    createOrderSchema,
    'body'
  ),

  checkoutController.createOrder
);

/**
 * POST /api/public/checkout/orders/:orderId/customer
 *
 * Associates customer/contact information
 * with an existing pending order.
 *
 * Intended checkout flow:
 *
 * 1. User selects tickets
 * 2. Pending order is created
 * 3. User reaches checkout
 * 4. User enters email / phone / name
 * 5. Customer is resolved or created
 * 6. CustomerId is attached to Orders
 */
router.post(
  '/checkout/orders/:orderId/customer',

  validateSchema(
    attachCustomerParamsSchema,
    'params'
  ),

  validateSchema(
    attachCustomerSchema,
    'body'
  ),

  checkoutController.attachCustomer
);

/**
 * POST /api/public/checkout/orders/:orderId/confirm
 *
 * Marks a pending order as paid
 * and emits its tickets.
 *
 * Safe to replay because payment
 * confirmation is idempotent.
 */
router.post(
  '/checkout/orders/:orderId/confirm',

  validateSchema(
    confirmOrderParamsSchema,
    'params'
  ),

  validateSchema(
    confirmOrderSchema,
    'body'
  ),

  checkoutController.confirmOrder
);

/**
 * GET /api/public/checkout/orders/:orderId/status
 *
 * Reads the current order status.
 *
 * Possible values:
 *
 * - pending
 * - paid
 * - cancelled
 * - refunded
 */
router.get(
  '/checkout/orders/:orderId/status',

  validateSchema(
    cancelOrderParamsSchema,
    'params'
  ),

  checkoutController.getOrderStatus
);

/**
 * POST /api/public/checkout/orders/:orderId/cancel
 *
 * Cancels a pending checkout order.
 *
 * Once cancelled:
 *
 * - the order stops consuming inventory
 * - the reserved tickets become available
 * - Socket.IO emits inventory:updated
 * - connected SeatMaps refetch availability
 *
 * The operation is idempotent for an
 * already-cancelled order.
 */
router.post(
  '/checkout/orders/:orderId/cancel',

  validateSchema(
    cancelOrderParamsSchema,
    'params'
  ),

  checkoutController.cancelOrder
);

/**
 * GET /api/public/checkout/orders/:orderId
 *
 * Returns the authoritative checkout detail
 * for an already-created order.
 *
 * This includes:
 *
 * - event
 * - currency
 * - pricing
 * - items
 * - reservation expiration
 * - current order status
 *
 * IMPORTANT:
 *
 * Prices are read directly from SQL Server.
 * Browser/sessionStorage values are not used
 * as payment authority.
 *
 * Keep this route AFTER more specific GET
 * routes such as /:orderId/status.
 */
router.get(
  '/checkout/orders/:orderId',

  validateSchema(
    cancelOrderParamsSchema,
    'params'
  ),

  checkoutController.getOrder
);

export default router;