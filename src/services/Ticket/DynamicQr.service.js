import crypto from 'crypto';

import {
  listCustomerTicketsByAuth0Subject,
} from './Ticket.service.js';

import {
  AppError,
} from '../../utils/AppError.js';

const QR_VERSION =
  'PTXQR1';

const WINDOW_MS =
  10_000;

/* =========================================================
 * HELPERS
 * ======================================================= */

function normalizeText(
  value
) {
  return typeof value ===
    'string'
    ? value.trim()
    : '';
}

function getDynamicQrSecret() {
  const secret =
    normalizeText(
      process.env
        .DYNAMIC_QR_SECRET
    );

  if (!secret) {
    throw new AppError(
      'Dynamic QR service is not configured.',
      500,
      'DYNAMIC_QR_SECRET_NOT_CONFIGURED'
    );
  }

  return secret;
}

function toBase64Url(
  value
) {
  return Buffer
    .from(
      value,
      'utf8'
    )
    .toString(
      'base64url'
    );
}

function getWindow(
  timestamp =
    Date.now()
) {
  return Math.floor(
    timestamp /
      WINDOW_MS
  );
}

/* =========================================================
 * SIGNATURE
 * ======================================================= */

function createSignature({
  ticket,
  window,
  secret,
}) {
  /*
   * Fórmula solicitada:
   *
   * id
   * + order
   * + tier
   * + row/col
   * + QRCode
   * + fecha/ventana actual
   *
   * Se usa "|" como separador para evitar
   * ambigüedades entre los campos.
   */

  const rowAndCol =
    `${normalizeText(
      ticket.rowLabel
    )}${normalizeText(
      ticket.colLabel
    )}`;

  const canonicalPayload =
    [
      normalizeText(
        ticket.id
      ),

      normalizeText(
        ticket.orderCode
      ),

      normalizeText(
        ticket.tierName
      ),

      rowAndCol,

      normalizeText(
        ticket.ticketCode
      ),

      String(
        window
      ),
    ].join('|');

  return crypto
    .createHmac(
      'sha256',
      secret
    )
    .update(
      canonicalPayload,
      'utf8'
    )
    .digest(
      'base64url'
    );
}

/* =========================================================
 * TOKEN
 * ======================================================= */

function createToken({
  ticket,
  window,
  secret,
}) {
  /*
   * El QR NO contiene:
   *
   * - orderCode
   * - tier
   * - row
   * - col
   * - QRCode original
   *
   * Esos datos solamente participan
   * en la firma del lado del Backend.
   */

  const body = {
    v: 1,

    ticketId:
      ticket.id,

    window,
  };

  const encodedBody =
    toBase64Url(
      JSON.stringify(
        body
      )
    );

  const signature =
    createSignature({
      ticket,
      window,
      secret,
    });

  return [
    QR_VERSION,
    encodedBody,
    signature,
  ].join('.');
}

/* =========================================================
 * CUSTOMER DYNAMIC QR
 * ======================================================= */

export async function getCustomerDynamicQr({
  ticketId,
  auth0Subject,
}) {
  const normalizedTicketId =
    normalizeText(
      ticketId
    );

  const normalizedSubject =
    normalizeText(
      auth0Subject
    );

  if (!normalizedTicketId) {
    throw new AppError(
      'Ticket id is required.',
      400,
      'TICKET_ID_REQUIRED'
    );
  }

  if (!normalizedSubject) {
    throw new AppError(
      'Authenticated customer identity is required.',
      401,
      'CUSTOMER_IDENTITY_REQUIRED'
    );
  }

  /*
   * Reutilizamos el query existente.
   *
   * Esto garantiza que solamente
   * podemos encontrar tickets que
   * pertenezcan al Auth0 subject
   * autenticado.
   */

  const customerTickets =
    await listCustomerTicketsByAuth0Subject(
      normalizedSubject
    );

  const ticket =
    customerTickets.find(
      (item) =>
        String(
          item.id
        ).toLowerCase() ===
        normalizedTicketId
          .toLowerCase()
    );

  if (!ticket) {
    throw new AppError(
      'Ticket was not found.',
      404,
      'CUSTOMER_TICKET_NOT_FOUND'
    );
  }

  const status =
    normalizeText(
      ticket.status
    ).toLowerCase();

  /*
   * Solamente un ticket emitido
   * puede generar acceso dinámico.
   */

  if (
    status !==
    'issued'
  ) {
    throw new AppError(
      'Dynamic QR is not available for this ticket.',
      409,
      'DYNAMIC_QR_NOT_AVAILABLE'
    );
  }

  if (
    !normalizeText(
      ticket.ticketCode
    )
  ) {
    throw new AppError(
      'Ticket does not have a base QR code.',
      409,
      'BASE_QR_CODE_NOT_AVAILABLE'
    );
  }

  const secret =
    getDynamicQrSecret();

  const now =
    Date.now();

  const window =
    getWindow(
      now
    );

  const expiresAtMs =
    (
      window + 1
    ) *
    WINDOW_MS;

  const token =
    createToken({
      ticket,
      window,
      secret,
    });

  return {
    token,

    expiresAt:
      new Date(
        expiresAtMs
      ).toISOString(),

    refreshInMs:
      Math.max(
        0,
        expiresAtMs -
          now
      ),

    validForSeconds:
      10,

    window,
  };
}