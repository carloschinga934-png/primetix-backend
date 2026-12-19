import * as reportService
  from '../../services/Report/Report.service.js';

/* =========================================================
 * ADMIN REPORTS
 * ======================================================= */

/**
 * GET /api/v1/admin/reports
 *
 * Optional query params:
 * - eventId
 * - dateFrom
 * - dateTo
 *
 * Examples:
 *
 * GET /api/v1/admin/reports
 *
 * GET /api/v1/admin/reports
 *   ?eventId=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 *
 * GET /api/v1/admin/reports
 *   ?dateFrom=2026-08-01
 *   &dateTo=2026-08-31
 *
 * GET /api/v1/admin/reports
 *   ?eventId=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
 *   &dateFrom=2026-08-01
 *   &dateTo=2026-08-31
 */
export async function getAdminReports(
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
      await reportService
        .getAdminReports(
          filters
        );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (
    error
  ) {
    return next(
      error
    );
  }
}