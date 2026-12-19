import * as dashboardService
  from '../../services/Dashboard/Dashboard.service.js';

/**
 * Returns administrative dashboard metrics.
 *
 * Optional query params:
 * - eventId
 * - dateFrom
 * - dateTo
 *
 * Example:
 *
 * GET /api/v1/admin/dashboard/metrics
 *
 * GET /api/v1/admin/dashboard/metrics
 *   ?eventId=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 *
 * GET /api/v1/admin/dashboard/metrics
 *   ?dateFrom=2026-08-01
 *   &dateTo=2026-08-31
 */
export async function getAdminDashboardMetrics(
  req,
  res,
  next
) {
  try {
    const eventId =
      typeof req.query.eventId ===
      'string'
        ? req.query.eventId.trim()
        : '';

    const dateFrom =
      typeof req.query.dateFrom ===
      'string'
        ? req.query.dateFrom.trim()
        : '';

    const dateTo =
      typeof req.query.dateTo ===
      'string'
        ? req.query.dateTo.trim()
        : '';

    const filters = {
      eventId:
        eventId ||
        null,

      dateFrom:
        dateFrom ||
        null,

      dateTo:
        dateTo ||
        null,
    };

    const result =
      await dashboardService
        .getAdminDashboardMetrics(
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