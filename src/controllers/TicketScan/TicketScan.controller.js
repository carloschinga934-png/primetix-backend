import * as ticketScanService
  from '../../services/TicketScan/TicketScan.service.js';

/* =========================================================
 * VALIDATE SCAN
 * ======================================================= */

/**
 * POST /api/v1/admin/ticket-scans/validate
 *
 * Validates a QR code and registers
 * the scan attempt.
 *
 * JWT payload:
 *
 * {
 *   id,
 *   email,
 *   role
 * }
 */
export async function validateTicketScan(
  req,
  res,
  next
) {
  try {
    const qrCode =
      typeof req.body?.qrCode ===
      'string'
        ? req.body.qrCode
        : '';

    const gateName =
      typeof req.body?.gateName ===
      'string'
        ? req.body.gateName
        : null;

    /*
     * auth.js stores the decoded
     * JWT directly in req.user.
     */
    const scannerUserId =
      req.user?.id ??
      null;

    const scannerRole =
      req.user?.role ??
      '';

    const result =
      await ticketScanService
        .validateTicketScan({
          qrCode,
          scannerUserId,
          scannerRole,
          gateName,
        });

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

/* =========================================================
 * EVENTS
 * ======================================================= */

/**
 * GET /api/v1/admin/ticket-scans/events
 *
 * Returns events and their
 * scan metrics.
 */
export async function listAdminTicketScanEvents(
  req,
  res,
  next
) {
  try {
    const result =
      await ticketScanService
        .listAdminTicketScanEvents();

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

/* =========================================================
 * LIST
 * ======================================================= */

/**
 * GET /api/v1/admin/ticket-scans
 *
 * Optional query parameters:
 *
 * eventId
 * result
 * search
 */
export async function listAdminTicketScans(
  req,
  res,
  next
) {
  try {
    const eventId =
      typeof req.query.eventId ===
      'string'
        ? req.query.eventId
        : null;

    const resultFilter =
      typeof req.query.result ===
      'string'
        ? req.query.result
        : null;

    const search =
      typeof req.query.search ===
      'string'
        ? req.query.search
        : null;

    const result =
      await ticketScanService
        .listAdminTicketScans({
          eventId,
          result:
            resultFilter,
          search,
        });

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

/* =========================================================
 * DETAIL
 * ======================================================= */

/**
 * GET /api/v1/admin/ticket-scans/:scanId
 *
 * Returns one scan record.
 */
export async function getAdminTicketScanById(
  req,
  res,
  next
) {
  try {
    const scanId =
      typeof req.params.scanId ===
      'string'
        ? req.params.scanId
        : '';

    const result =
      await ticketScanService
        .getAdminTicketScanById(
          scanId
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