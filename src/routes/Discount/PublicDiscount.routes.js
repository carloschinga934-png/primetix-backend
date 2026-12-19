import { Router } from 'express';

import * as discountController from '../../controllers/Discount/Discount.controller.js';

import { validateSchema } from '../../middlewares/validate.js';

import {
  getPublicDiscountsParamsSchema,
  getPublicDiscountsQuerySchema,
  validatePublicDiscountSchema,
  redeemPublicDiscountParamsSchema,
redeemPublicDiscountSchema,
} from '../../validations/Discount.validation.js';

const router = Router();

/**
 * GET /api/public/events/:slug/discounts
 *
 * Returns active public discounts.
 * Promotional codes/tokens are never exposed.
 */
router.get(
  '/events/:slug/discounts',
  validateSchema(
    getPublicDiscountsParamsSchema,
    'params'
  ),
  validateSchema(
    getPublicDiscountsQuerySchema,
    'query'
  ),
  discountController.getPublicEventDiscounts
);

/**
 * POST /api/public/checkout/discounts/validate
 *
 * Validates a promotional code/token
 * without consuming it.
 */
router.post(
  '/checkout/discounts/validate',
  validateSchema(
    validatePublicDiscountSchema,
    'body'
  ),
  discountController.validatePublicDiscount
);
router.post(
  '/checkout/orders/:orderId/discount-redeem',

  validateSchema(
    redeemPublicDiscountParamsSchema,
    'params'
  ),

  validateSchema(
    redeemPublicDiscountSchema,
    'body'
  ),

  discountController
    .redeemPublicDiscount
);

export default router;