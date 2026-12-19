import { Router } from 'express';

import * as discountController
  from '../../controllers/Discount/Discount.controller.js';

import { auth }
  from '../../middlewares/auth.js';

import { requirePermission }
  from '../../middlewares/permissions.js';

import { validateSchema }
  from '../../middlewares/validate.js';

import {
  createDiscountSchema,
  updateDiscountSchema,
  getDiscountByIdSchema,
  listDiscountsQuerySchema,
  listDiscountEventsQuerySchema,
} from '../../validations/Discount.validation.js';

const router = Router();

/* =========================================================
 * DISCOUNTS
 * ======================================================= */

/**
 * GET /api/v1/admin/discounts/events
 *
 * Returns events for the
 * BackOffice discount selector.
 *
 * Permission:
 * discounts.read
 */
router.get(
  '/discounts/events',
  auth,
  requirePermission(
    'discounts',
    'read'
  ),
  validateSchema(
    listDiscountEventsQuerySchema,
    'query'
  ),
  discountController.listDiscountEvents
);

/**
 * GET /api/v1/admin/discounts
 *
 * Returns discounts for an event.
 *
 * Permission:
 * discounts.read
 */
router.get(
  '/discounts',
  auth,
  requirePermission(
    'discounts',
    'read'
  ),
  validateSchema(
    listDiscountsQuerySchema,
    'query'
  ),
  discountController.listDiscounts
);

/**
 * GET /api/v1/admin/discounts/:id
 *
 * Returns one discount by ID.
 *
 * Permission:
 * discounts.read
 */
router.get(
  '/discounts/:id',
  auth,
  requirePermission(
    'discounts',
    'read'
  ),
  validateSchema(
    getDiscountByIdSchema,
    'params'
  ),
  discountController.getDiscountById
);

/**
 * POST /api/v1/admin/discounts
 *
 * Creates a discount.
 *
 * Permission:
 * discounts.create
 */
router.post(
  '/discounts',
  auth,
  requirePermission(
    'discounts',
    'create'
  ),
  validateSchema(
    createDiscountSchema,
    'body'
  ),
  discountController.createDiscount
);

/**
 * PUT /api/v1/admin/discounts/:id
 *
 * Updates a discount.
 *
 * Permission:
 * discounts.update
 */
router.put(
  '/discounts/:id',
  auth,
  requirePermission(
    'discounts',
    'update'
  ),
  validateSchema(
    getDiscountByIdSchema,
    'params'
  ),
  validateSchema(
    updateDiscountSchema,
    'body'
  ),
  discountController.updateDiscount
);

/**
 * DELETE /api/v1/admin/discounts/:id
 *
 * Soft-deletes a discount.
 *
 * Permission:
 * discounts.delete
 */
router.delete(
  '/discounts/:id',
  auth,
  requirePermission(
    'discounts',
    'delete'
  ),
  validateSchema(
    getDiscountByIdSchema,
    'params'
  ),
  discountController.deleteDiscount
);

export default router;