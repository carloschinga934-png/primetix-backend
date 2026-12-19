import {
  ACCEPT_TICKET_TRANSFER,
  CANCEL_TICKET_TRANSFER,
  CREATE_TICKET_TRANSFER,
  GET_ACTIVE_TRANSFER_BY_TICKET_ID,
  GET_CUSTOMER_BY_EMAIL,
  GET_OWNED_TICKET,
  LIST_RECEIVED_TRANSFERS,
  LIST_SENT_TRANSFERS,
} from '../../database/queries/ticketTransferQueries.js';

import {
  ensureAuthenticatedCustomer,
} from '../Customer/CustomerAccount.service.js';

/* =========================================================
 * HELPERS
 * ======================================================= */

function normalizeEmail(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase();
}

function normalizeOptionalText(
  value
) {
  const normalized =
    String(value ?? '')
      .trim();

  return normalized || null;
}

function createServiceError(
  status,
  code,
  message
) {
  const error =
    new Error(message);

  error.status =
    status;

  error.code =
    code;

  return error;
}

/* =========================================================
 * CREATE TRANSFER
 * ======================================================= */

export async function createTicketTransfer({
  ticketId,
  auth0Subject,
  recipientEmail,
  recipientName = null,
  notes = null,
}) {
  if (!ticketId) {
    throw createServiceError(
      400,
      'TICKET_ID_REQUIRED',
      'El ticket es obligatorio.'
    );
  }

  if (!auth0Subject) {
    throw createServiceError(
      401,
      'AUTH_REQUIRED',
      'Se requiere autenticación.'
    );
  }

  const normalizedRecipientEmail =
    normalizeEmail(
      recipientEmail
    );

  if (!normalizedRecipientEmail) {
    throw createServiceError(
      400,
      'RECIPIENT_EMAIL_REQUIRED',
      'El correo del destinatario es obligatorio.'
    );
  }

  /*
   * Validate ownership before creating
   * the transfer.
   *
   * CREATE_TICKET_TRANSFER validates
   * ownership again inside its SQL
   * transaction.
   */
  const ticket =
    await GET_OWNED_TICKET(
      ticketId,
      auth0Subject
    );

  if (!ticket) {
    throw createServiceError(
      404,
      'TICKET_NOT_FOUND_OR_NOT_OWNED',
      'No se encontró el ticket o no pertenece al usuario autenticado.'
    );
  }

  if (
    ticket.status !==
    'issued'
  ) {
    throw createServiceError(
      409,
      'TICKET_NOT_TRANSFERABLE',
      'Solo se pueden transferir tickets emitidos y vigentes.'
    );
  }

  const normalizedSenderEmail =
    normalizeEmail(
      ticket.ownerEmail
    );

  if (!normalizedSenderEmail) {
    throw createServiceError(
      409,
      'SENDER_EMAIL_NOT_AVAILABLE',
      'No se pudo determinar el correo del propietario del ticket.'
    );
  }

  if (
    normalizedSenderEmail ===
    normalizedRecipientEmail
  ) {
    throw createServiceError(
      409,
      'SELF_TRANSFER_NOT_ALLOWED',
      'No puedes transferirte una entrada a tu propio correo.'
    );
  }

  /*
   * This preliminary check is useful for
   * returning a fast response.
   *
   * The definitive duplicate protection
   * happens again inside the SERIALIZABLE
   * transaction in CREATE_TICKET_TRANSFER.
   */
  const activeTransfer =
    await GET_ACTIVE_TRANSFER_BY_TICKET_ID(
      ticketId
    );

  if (activeTransfer) {
    throw createServiceError(
      409,
      'ACTIVE_TRANSFER_ALREADY_EXISTS',
      'Este ticket ya tiene una transferencia pendiente.'
    );
  }

  /*
   * Recipient account is optional during
   * transfer creation.
   *
   * If it already exists, its name can be
   * used when no recipientName was supplied.
   */
  const recipientCustomer =
    await GET_CUSTOMER_BY_EMAIL(
      normalizedRecipientEmail
    );

  const resolvedRecipientName =
    normalizeOptionalText(
      recipientName
    ) ??
    normalizeOptionalText(
      recipientCustomer?.fullName
    );

  /*
   * Transfers expire after 48 hours.
   */
  const expiresAt =
    new Date(
      Date.now() +
      (
        48 *
        60 *
        60 *
        1000
      )
    );

  const result =
    await CREATE_TICKET_TRANSFER({
      ticketId:
        ticket.id,

      senderUserId:
        auth0Subject,

      senderEmail:
        normalizedSenderEmail,

      recipientEmail:
        normalizedRecipientEmail,

      recipientName:
        resolvedRecipientName,

      expiresAt,

      notes:
        normalizeOptionalText(
          notes
        ),
    });

  if (!result?.ok) {
    switch (result?.code) {
      case 'TICKET_NOT_FOUND':
        throw createServiceError(
          404,
          result.code,
          'No se encontró el ticket.'
        );

      case 'TICKET_NOT_OWNED_BY_SENDER':
        throw createServiceError(
          403,
          result.code,
          'El ticket ya no pertenece al usuario autenticado.'
        );

      case 'TICKET_NOT_TRANSFERABLE':
        throw createServiceError(
          409,
          result.code,
          'El ticket ya no puede ser transferido.'
        );

      case 'ACTIVE_TRANSFER_EXISTS':
        throw createServiceError(
          409,
          result.code,
          'Este ticket ya tiene una transferencia pendiente.'
        );

      default:
        throw createServiceError(
          500,
          'TRANSFER_CREATE_FAILED',
          'No se pudo crear la transferencia.'
        );
    }
  }

  return {
    ...result.transfer,

    ticket: {
      id:
        ticket.id,

      ticketCode:
        ticket.ticketCode,

      status:
        ticket.status,

      eventId:
        ticket.eventId,

      eventName:
        ticket.eventName,

      eventSlug:
        ticket.eventSlug,

      tierId:
        ticket.tierId,

      tierName:
        ticket.tierName,

      localityId:
        ticket.localityId,

      localityName:
        ticket.localityName,

      sectionId:
        ticket.sectionId,

      sectionName:
        ticket.sectionName,

      seatLabel:
        ticket.seatLabel,

      rowLabel:
        ticket.rowLabel,

      colLabel:
        ticket.colLabel,

      orderId:
        ticket.orderId,

      orderCode:
        ticket.orderCode,
    },
  };
}

/* =========================================================
 * LIST SENT
 * ======================================================= */

export async function listSentTicketTransfers(
  auth0Subject
) {
  if (!auth0Subject) {
    throw createServiceError(
      401,
      'AUTH_REQUIRED',
      'Se requiere autenticación.'
    );
  }

  const result =
    await LIST_SENT_TRANSFERS(
      auth0Subject
    );

  return (
    result.recordset ??
    []
  );
}

/* =========================================================
 * LIST RECEIVED
 * ======================================================= */

export async function listReceivedTicketTransfers({
  auth0Subject,
  email,
}) {
  if (!auth0Subject) {
    throw createServiceError(
      401,
      'AUTH_REQUIRED',
      'Se requiere autenticación.'
    );
  }

  const normalizedEmail =
    normalizeEmail(
      email
    );

  if (!normalizedEmail) {
    throw createServiceError(
      409,
      'AUTHENTICATED_EMAIL_REQUIRED',
      'La cuenta autenticada no tiene un correo válido asociado.'
    );
  }

  /*
   * Garantiza que el usuario autenticado de Auth0
   * tenga un Customer local de Primetix.
   *
   * El Auth0Subject y el email provienen de una
   * capa server-side confiable.
   */
  await ensureAuthenticatedCustomer({
    auth0Subject,
    email:
      normalizedEmail,
  });

  const result =
    await LIST_RECEIVED_TRANSFERS(
      auth0Subject
    );

  return (
    result.recordset ??
    []
  );
}

/* =========================================================
 * ACCEPT
 * ======================================================= */

export async function acceptTicketTransfer({
  transferId,
  auth0Subject,
  email,
}) {
  if (!transferId) {
    throw createServiceError(
      400,
      'TRANSFER_ID_REQUIRED',
      'La transferencia es obligatoria.'
    );
  }

  if (!auth0Subject) {
    throw createServiceError(
      401,
      'AUTH_REQUIRED',
      'Se requiere autenticación.'
    );
  }

  const normalizedEmail =
    normalizeEmail(
      email
    );

  if (!normalizedEmail) {
    throw createServiceError(
      409,
      'AUTHENTICATED_EMAIL_REQUIRED',
      'La cuenta autenticada no tiene un correo válido asociado.'
    );
  }

  /*
   * Antes de aceptar, garantizamos que exista
   * el Customer asociado a esta identidad Auth0.
   *
   * ACCEPT_TICKET_TRANSFER seguirá validando
   * posteriormente que el correo del Customer
   * coincida con TicketTransfers.RecipientEmail.
   */
  await ensureAuthenticatedCustomer({
    auth0Subject,
    email:
      normalizedEmail,
  });

  const result =
    await ACCEPT_TICKET_TRANSFER({
      transferId,

      recipientAuth0Subject:
        auth0Subject,
    });

  if (result?.ok) {
    return {
      transfer:
        result.transfer,

      ticket:
        result.ticket,
    };
  }

  switch (result?.code) {
    case 'RECIPIENT_CUSTOMER_NOT_FOUND':
      throw createServiceError(
        404,
        result.code,
        'No se encontró el cliente destinatario asociado a la cuenta autenticada.'
      );

    case 'RECIPIENT_EMAIL_NOT_FOUND':
      throw createServiceError(
        409,
        result.code,
        'La cuenta del destinatario no tiene un correo válido asociado.'
      );

    case 'TRANSFER_NOT_FOUND':
      throw createServiceError(
        404,
        result.code,
        'No se encontró la transferencia.'
      );

    case 'TRANSFER_NOT_PENDING':
      throw createServiceError(
        409,
        result.code,
        'La transferencia ya no está pendiente.'
      );

    case 'TRANSFER_EXPIRED':
      throw createServiceError(
        409,
        result.code,
        'La transferencia ha vencido.'
      );

    case 'TRANSFER_RECIPIENT_MISMATCH':
      throw createServiceError(
        403,
        result.code,
        'La transferencia no corresponde al usuario autenticado.'
      );

    case 'TICKET_NOT_TRANSFERABLE':
      throw createServiceError(
        409,
        result.code,
        'El ticket ya no puede ser transferido.'
      );

    case 'TICKET_OWNER_CHANGED':
      throw createServiceError(
        409,
        result.code,
        'El propietario del ticket cambió desde que se creó la transferencia.'
      );

    case 'TICKET_ALREADY_OWNED_BY_RECIPIENT':
      throw createServiceError(
        409,
        result.code,
        'El ticket ya pertenece al destinatario.'
      );

    case 'TICKET_OWNERSHIP_UPDATE_FAILED':
      throw createServiceError(
        409,
        result.code,
        'No fue posible actualizar el propietario del ticket.'
      );

    case 'TRANSFER_COMPLETION_FAILED':
      throw createServiceError(
        409,
        result.code,
        'No fue posible completar la transferencia.'
      );

    default:
      throw createServiceError(
        500,
        'TRANSFER_ACCEPT_FAILED',
        'No se pudo aceptar la transferencia.'
      );
  }
}

/* =========================================================
 * CANCEL
 * ======================================================= */

export async function cancelTicketTransfer({
  transferId,
  auth0Subject,
}) {
  if (!transferId) {
    throw createServiceError(
      400,
      'TRANSFER_ID_REQUIRED',
      'La transferencia es obligatoria.'
    );
  }

  if (!auth0Subject) {
    throw createServiceError(
      401,
      'AUTH_REQUIRED',
      'Se requiere autenticación.'
    );
  }

  const result =
    await CANCEL_TICKET_TRANSFER({
      transferId,

      senderAuth0Subject:
        auth0Subject,
    });

  if (result?.ok) {
    return result.transfer;
  }

  switch (result?.code) {
    case 'TRANSFER_EXPIRED':
      throw createServiceError(
        409,
        result.code,
        'La transferencia ya ha vencido.'
      );

    case 'TRANSFER_NOT_CANCELLABLE':
      throw createServiceError(
        404,
        result.code,
        'No se encontró una transferencia pendiente que puedas cancelar.'
      );

    default:
      throw createServiceError(
        500,
        'TRANSFER_CANCEL_FAILED',
        'No se pudo cancelar la transferencia.'
      );
  }
}