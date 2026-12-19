import * as ticketService
  from '../../services/Ticket/Ticket.service.js';

import {
  getCustomerDynamicQr as getCustomerDynamicQrService,
} from '../../services/Ticket/DynamicQr.service.js';

/* =========================================================
 * ADMIN EVENTS
 * ======================================================= */

/**
 * GET /api/v1/admin/tickets/events
 *
 * Returns available events for
 * administrative ticket management.
 */
export async function listAdminTicketEvents(
  req,
  res,
  next
) {
  try {
    const result =
      await ticketService
        .listAdminTicketEvents();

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
 * ADMIN LIST
 * ======================================================= */

/**
 * GET /api/v1/admin/tickets
 *
 * Optional query params:
 * - eventId
 * - status
 * - search
 */
export async function listAdminTickets(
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

    const status =
      typeof req.query.status ===
      'string'
        ? req.query.status.trim()
        : '';

    const search =
      typeof req.query.search ===
      'string'
        ? req.query.search.trim()
        : '';

    const result =
      await ticketService
        .listAdminTickets({
          eventId:
            eventId ||
            null,

          status:
            status ||
            null,

          search:
            search ||
            null,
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
 * ADMIN DETAIL
 * ======================================================= */

/**
 * GET /api/v1/admin/tickets/:ticketId
 *
 * Returns one administrative ticket.
 */
export async function getAdminTicketById(
  req,
  res,
  next
) {
  try {
    const ticketId =
      typeof req.params.ticketId ===
      'string'
        ? req.params.ticketId.trim()
        : '';

    const result =
      await ticketService
        .getAdminTicketById(
          ticketId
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

/* =========================================================
 * CUSTOMER TICKETS
 * ======================================================= */

/**
 * GET /api/v1/customer/tickets
 *
 * Returns all tickets belonging
 * to the authenticated customer.
 *
 * SECURITY:
 *
 * CustomerId is intentionally NOT
 * accepted from query params or body.
 *
 * The Auth0 subject must come from
 * trusted server-side Primetix code.
 */
export async function listCustomerTickets(
  req,
  res,
  next
) {
  try {
    const rawAuth0Subject =
      req.headers[
        'x-auth0-subject'
      ];

    const auth0Subject =
      typeof rawAuth0Subject ===
      'string'
        ? rawAuth0Subject.trim()
        : '';

    if (!auth0Subject) {
      const error =
        new Error(
          'Authenticated customer identity is required.'
        );

      error.status =
        401;

      error.code =
        'CUSTOMER_IDENTITY_REQUIRED';

      return next(
        error
      );
    }

    const result =
      await ticketService
        .listCustomerTicketsByAuth0Subject(
          auth0Subject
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

/* =========================================================
 * CUSTOMER DYNAMIC QR
 * ======================================================= */

/**
 * GET /api/v1/customer/tickets/:ticketId/dynamic-qr
 *
 * Returns a short-lived signed QR token
 * belonging to the authenticated customer.
 *
 * SECURITY:
 *
 * - CustomerId is never accepted from the browser.
 * - Auth0 subject comes from trusted server-side code.
 * - Ticket ownership is verified by the service.
 * - The QR token expires after its 10-second window.
 * - The signing secret never reaches the Frontend.
 */
export async function getCustomerDynamicQr(
  req,
  res,
  next
) {
  try {
    const rawAuth0Subject =
      req.headers[
        'x-auth0-subject'
      ];

    const auth0Subject =
      typeof rawAuth0Subject ===
      'string'
        ? rawAuth0Subject.trim()
        : '';

    const ticketId =
      typeof req.params.ticketId ===
      'string'
        ? req.params.ticketId.trim()
        : '';

    if (!auth0Subject) {
      const error =
        new Error(
          'Authenticated customer identity is required.'
        );

      error.status =
        401;

      error.code =
        'CUSTOMER_IDENTITY_REQUIRED';

      return next(
        error
      );
    }

    if (!ticketId) {
      const error =
        new Error(
          'Ticket id is required.'
        );

      error.status =
        400;

      error.code =
        'TICKET_ID_REQUIRED';

      return next(
        error
      );
    }

    const result =
      await getCustomerDynamicQrService({
        ticketId,
        auth0Subject,
      });

    /*
     * Dynamic QR responses must never
     * be cached because the token
     * expires every 10 seconds.
     */
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate'
    );

    res.setHeader(
      'Pragma',
      'no-cache'
    );

    res.setHeader(
      'Expires',
      '0'
    );

    res.setHeader(
      'Surrogate-Control',
      'no-store'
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