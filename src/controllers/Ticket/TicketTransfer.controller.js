import {
  acceptTicketTransfer,
  cancelTicketTransfer,
  createTicketTransfer,
  listReceivedTicketTransfers,
  listSentTicketTransfers,
} from '../../services/Ticket/TicketTransfer.service.js';

/* =========================================================
 * HELPERS
 * ======================================================= */

function getAuth0Subject(req) {
  const value =
    req.headers['x-auth0-subject'];

  return typeof value === 'string'
    ? value.trim()
    : null;
}

function getAuth0Email(req) {
  const value =
    req.headers['x-auth0-email'];

  return typeof value === 'string'
    ? value.trim().toLowerCase()
    : null;
}

function sendError(
  res,
  error
) {
  const status =
    Number(
      error?.status
    ) || 500;

  const code =
    error?.code ||
    'INTERNAL_SERVER_ERROR';

  const message =
    error?.message ||
    'Ocurrió un error interno.';

  return res
    .status(status)
    .json({
      ok: false,
      error: {
        code,
        message,
      },
    });
}

/* =========================================================
 * CREATE
 * ======================================================= */

/**
 * POST /api/v1/customer/ticket-transfers
 */
export async function createTransfer(
  req,
  res,
  next
) {
  try {
    const auth0Subject =
      getAuth0Subject(req);

    const {
      ticketId,
      recipientEmail,
      recipientName = null,
      notes = null,
    } = req.body ?? {};

    const transfer =
      await createTicketTransfer({
        ticketId,
        auth0Subject,
        recipientEmail,
        recipientName,
        notes,
      });

    return res
      .status(201)
      .json({
        ok: true,
        data: transfer,
      });
  } catch (error) {
    if (
      error?.status
    ) {
      return sendError(
        res,
        error
      );
    }

    return next(error);
  }
}

/* =========================================================
 * SENT
 * ======================================================= */

/**
 * GET /api/v1/customer/ticket-transfers/sent
 */
export async function listSentTransfers(
  req,
  res,
  next
) {
  try {
    const auth0Subject =
      getAuth0Subject(req);

    const transfers =
      await listSentTicketTransfers(
        auth0Subject
      );

    return res.json({
      ok: true,
      data: transfers,
    });
  } catch (error) {
    if (
      error?.status
    ) {
      return sendError(
        res,
        error
      );
    }

    return next(error);
  }
}

/* =========================================================
 * RECEIVED
 * ======================================================= */

/**
 * GET /api/v1/customer/ticket-transfers/received
 */
export async function listReceivedTransfers(
  req,
  res,
  next
) {
  try {
    const auth0Subject =
      getAuth0Subject(req);

    const email =
      getAuth0Email(req);

    const transfers =
      await listReceivedTicketTransfers({
        auth0Subject,
        email,
      });

    return res.json({
      ok: true,
      data: transfers,
    });
  } catch (error) {
    if (
      error?.status
    ) {
      return sendError(
        res,
        error
      );
    }

    return next(error);
  }
}

/* =========================================================
 * ACCEPT
 * ======================================================= */

/**
 * POST /api/v1/customer/ticket-transfers/:transferId/accept
 */
export async function acceptTransfer(
  req,
  res,
  next
) {
  try {
    const auth0Subject =
      getAuth0Subject(req);

    const email =
      getAuth0Email(req);

    const {
      transferId,
    } = req.params;

    const transfer =
      await acceptTicketTransfer({
        transferId,
        auth0Subject,
        email,
      });

    return res.json({
      ok: true,
      data: transfer,
    });
  } catch (error) {
    if (
      error?.status
    ) {
      return sendError(
        res,
        error
      );
    }

    return next(error);
  }
}

/* =========================================================
 * CANCEL
 * ======================================================= */

/**
 * POST /api/v1/customer/ticket-transfers/:transferId/cancel
 */
export async function cancelTransfer(
  req,
  res,
  next
) {
  try {
    const auth0Subject =
      getAuth0Subject(req);

    const {
      transferId,
    } = req.params;

    const transfer =
      await cancelTicketTransfer({
        transferId,
        auth0Subject,
      });

    return res.json({
      ok: true,
      data: transfer,
    });
  } catch (error) {
    if (
      error?.status
    ) {
      return sendError(
        res,
        error
      );
    }

    return next(error);
  }
}