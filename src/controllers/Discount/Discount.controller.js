import * as discountService from '../../services/Discount/Discount.service.js';

/**
 * POST /api/v1/admin/discounts
 */
export async function createDiscount(
  req,
  res,
  next
) {
  try {
    const result =
      await discountService.createDiscount(
        req
      );

    return res
      .status(201)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/admin/discounts
 */
export async function listDiscounts(
  req,
  res,
  next
) {
  try {
    const result =
      await discountService.listDiscounts(
        req.query
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/admin/discounts/events
 */
export async function listDiscountEvents(
  req,
  res,
  next
) {
  try {
    const result =
      await discountService.listDiscountEvents(
        req.query
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/admin/discounts/:id
 */
export async function getDiscountById(
  req,
  res,
  next
) {
  try {
    const { id } = req.params;

    const result =
      await discountService.getDiscountById(
        id
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/v1/admin/discounts/:id
 */
export async function updateDiscount(
  req,
  res,
  next
) {
  try {
    const { id } = req.params;

    const result =
      await discountService.updateDiscount(
        id,
        req.body
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/v1/admin/discounts/:id
 */
export async function deleteDiscount(
  req,
  res,
  next
) {
  try {
    const { id } = req.params;

    await discountService.deleteDiscount(
      id,
      req
    );

    return res
      .status(204)
      .send();
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/public/events/:slug/discounts
 */
export async function getPublicEventDiscounts(
  req,
  res,
  next
) {
  try {
    const { slug } = req.params;

    const result =
      await discountService.getPublicEventDiscounts(
        slug,
        req.query
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}
/**
 * POST /api/public/checkout/discounts/validate
 */
export async function validatePublicDiscount(
  req,
  res,
  next
) {
  try {
    const result =
      await discountService.validatePublicDiscount(
        req.body
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}
export async function redeemPublicDiscount(
  req,
  res,
  next
) {
  try {
    const { orderId } =
      req.params;

    const result =
      await discountService
        .redeemPublicDiscount(
          orderId,
          req.body
        );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}