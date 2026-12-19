import * as salesService
  from '../../services/Sales/Sales.service.js';

/**
 * GET /api/v1/admin/sales/events
 *
 * Returns events available for the
 * administrative sales screen.
 */
export async function listAdminSalesEvents(
  req,
  res,
  next
) {
  try {
    const result =
      await salesService
        .listAdminSalesEvents();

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
 * GET /api/v1/admin/sales
 *
 * Optional query params:
 * - eventId
 * - status
 * - search
 */
export async function listAdminSales(
  req,
  res,
  next
) {
  try {
    const eventId =
      typeof req.query.eventId === 'string'
        ? req.query.eventId.trim()
        : '';

    const status =
      typeof req.query.status === 'string'
        ? req.query.status.trim()
        : '';

    const search =
      typeof req.query.search === 'string'
        ? req.query.search.trim()
        : '';

    const filters = {
      eventId:
        eventId || null,

      status:
        status || null,

      search:
        search || null,
    };

    const result =
      await salesService
        .listAdminSales(
          filters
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
 * GET /api/v1/admin/sales/:saleId
 *
 * Returns one sale with:
 * - customer metadata
 * - order items
 * - tickets
 * - payment information
 */
export async function getAdminSaleById(
  req,
  res,
  next
) {
  try {
    const saleId =
      typeof req.params.saleId === 'string'
        ? req.params.saleId.trim()
        : '';

    const result =
      await salesService
        .getAdminSaleById(
          saleId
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
 * PATCH /api/v1/admin/sales/:saleId/cancel
 *
 * Cancels an administrative sale.
 */
export async function cancelAdminSale(
  req,
  res,
  next
) {
  try {
    const saleId =
      typeof req.params.saleId === 'string'
        ? req.params.saleId.trim()
        : '';

    const result =
      await salesService
        .cancelAdminSale(
          saleId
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