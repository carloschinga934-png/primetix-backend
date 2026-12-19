import * as checkoutService from '../../services/Checkout/Checkout.service.js';

/**
 * POST /api/public/checkout/orders
 *
 * Creates a pending order with
 * server-side pricing.
 *
 * Customer is optional at this stage.
 */
export async function createOrder(
  req,
  res,
  next
) {
  try {
    const result =
      await checkoutService.createOrder(
        req.body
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
 * GET /api/public/checkout/orders/:orderId
 *
 * Returns authoritative checkout/order
 * information from the database.
 *
 * This endpoint is used after the order
 * has already been created and before
 * creating the Recurrente checkout.
 *
 * IMPORTANT:
 *
 * Prices and order items come from SQL,
 * never from sessionStorage/browser.
 */
export async function getOrder(
  req,
  res,
  next
) {
  try {
    const { orderId } =
      req.params;

    const result =
      await checkoutService
        .getOrder(
          orderId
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
 * POST /api/public/checkout/orders/:orderId/customer
 *
 * Associates a customer with an already-created
 * pending checkout order.
 *
 * This is used after the user reaches the
 * checkout/payment screen.
 */
export async function attachCustomer(
  req,
  res,
  next
) {
  try {
    const { orderId } =
      req.params;

    const result =
      await checkoutService
        .attachCustomerToOrder(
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

/**
 * POST /api/public/checkout/orders/:orderId/confirm
 *
 * Marks a pending order as paid
 * and emits its tickets.
 */
export async function confirmOrder(
  req,
  res,
  next
) {
  try {
    const { orderId } =
      req.params;

    const result =
      await checkoutService.confirmOrder(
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

/**
 * POST /api/public/checkout/orders/:orderId/cancel
 *
 * Cancels a pending checkout order.
 *
 * Once cancelled, the order stops
 * consuming reserved inventory.
 */
export async function cancelOrder(
  req,
  res,
  next
) {
  try {
    const { orderId } =
      req.params;

    const result =
      await checkoutService.cancelOrder(
        orderId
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
 * GET /api/public/checkout/orders/:orderId/status
 *
 * Returns the current status
 * of a checkout order.
 */
export async function getOrderStatus(
  req,
  res,
  next
) {
  try {
    const { orderId } =
      req.params;

    const result =
      await checkoutService
        .getOrderStatus(
          orderId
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