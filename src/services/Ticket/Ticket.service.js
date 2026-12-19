import {
  GET_ADMIN_TICKET_BY_ID,
  LIST_ADMIN_TICKET_EVENTS,
  LIST_ADMIN_TICKETS,
  LIST_CUSTOMER_TICKETS_BY_AUTH0_SUBJECT,
} from '../../database/queries/ticketQueries.js';

import {
  AppError,
} from '../../utils/AppError.js';

/* =========================================================
 * HELPERS
 * ======================================================= */

function toNumber(
  value
) {
  return (
    Number(
      value
    ) || 0
  );
}

function normalizeStatus(
  status
) {
  if (!status) {
    return null;
  }

  const normalized =
    String(status)
      .trim()
      .toLowerCase();

  const allowed =
    [
      'issued',
      'used',
      'revoked',
    ];

  if (
    !allowed.includes(
      normalized
    )
  ) {
    throw new AppError(
      'Invalid ticket status filter.',
      400,
      'INVALID_TICKET_STATUS'
    );
  }

  return normalized;
}

/* =========================================================
 * MAP TICKET
 *
 * Normaliza la respuesta SQL y conserva también la portada
 * del evento para BackOffice y Customer Tickets.
 * ======================================================= */

function mapTicket(
  row = {}
) {
  return {
    id:
      row.id,

    ticketCode:
      row.ticketCode,

    orderId:
      row.orderId,

    orderCode:
      row.orderCode,

    orderItemId:
      row.orderItemId,

    eventId:
      row.eventId,

    eventName:
      row.eventName,

    eventSlug:
      row.eventSlug,

    coverImageUrl:
      row.coverImageUrl ??
      null,

    tierId:
      row.tierId,

    tierName:
      row.tierName,

    localityId:
      row.localityId,

    localityName:
      row.localityName,

    sectionId:
      row.sectionId,

    sectionName:
      row.sectionName,

    seatLabel:
      row.seatLabel,

    rowLabel:
      row.rowLabel,

    colLabel:
      row.colLabel,

    status:
      row.status,

    priceCents:
      toNumber(
        row.priceCents
      ),

    currency: {
      id:
        row.currencyId,

      code:
        row.currencyCode,

      symbol:
        row.currencySymbol,
    },

    issuedAt:
      row.issuedAt,

    usedAt:
      row.usedAt,

    revokedAt:
      row.revokedAt,

    createdAt:
      row.createdAt,

    updatedAt:
      row.updatedAt,
  };
}

/* =========================================================
 * EVENTS
 * ======================================================= */

/**
 * Returns events available in the
 * administrative tickets module.
 */
export async function listAdminTicketEvents() {
  const result =
    await LIST_ADMIN_TICKET_EVENTS();

  const rows =
    result.recordset ??
    [];

  return rows.map(
    (
      row
    ) => ({
      id:
        row.id,

      name:
        row.name,

      slug:
        row.slug,

      coverImageUrl:
        row.coverImageUrl ??
        null,

      startsAt:
        row.startsAt,

      endsAt:
        row.endsAt,

      currency: {
        id:
          row.currencyId,

        code:
          row.currencyCode,

        symbol:
          row.currencySymbol,
      },

      metrics: {
        total:
          toNumber(
            row.totalTickets
          ),

        issued:
          toNumber(
            row.issuedTickets
          ),

        used:
          toNumber(
            row.usedTickets
          ),

        revoked:
          toNumber(
            row.revokedTickets
          ),
      },
    })
  );
}

/* =========================================================
 * LIST
 * ======================================================= */

/**
 * Returns administrative tickets
 * with optional filters.
 */
export async function listAdminTickets(
  filters = {}
) {
  const eventId =
    typeof filters.eventId ===
      'string'
      ? filters.eventId.trim()
      : '';

  const search =
    typeof filters.search ===
      'string'
      ? filters.search.trim()
      : '';

  const status =
    normalizeStatus(
      filters.status
    );

  const result =
    await LIST_ADMIN_TICKETS({
      eventId:
        eventId ||
        null,

      status,

      search:
        search ||
        null,
    });

  const rows =
    result.recordset ??
    [];

  return rows.map(
    mapTicket
  );
}

/* =========================================================
 * DETAIL
 * ======================================================= */

/**
 * Returns one administrative
 * ticket by id.
 */
export async function getAdminTicketById(
  ticketId
) {
  const result =
    await GET_ADMIN_TICKET_BY_ID(
      ticketId
    );

  if (!result) {
    throw new AppError(
      'Ticket not found.',
      404,
      'TICKET_NOT_FOUND'
    );
  }

  return {
    ...mapTicket(
      result
    ),

    order: {
      status: {
        id:
          result.orderStatusId,

        code:
          result.orderStatusCode,

        name:
          result.orderStatusName,
      },

      payment: {
        provider:
          result.paymentProvider,

        intentId:
          result.paymentIntentId,

        method:
          result.paymentMethod,
      },

      sourceChannel:
        result.sourceChannel,

      paidAt:
        result.paidAt,
    },
  };
}

/* =========================================================
 * CUSTOMER TICKETS
 * ======================================================= */

/**
 * Returns all tickets belonging to the Customer
 * identified by its trusted Auth0 subject.
 */
export async function listCustomerTicketsByAuth0Subject(
  auth0Subject
) {
  const subject =
    typeof auth0Subject ===
      'string'
      ? auth0Subject.trim()
      : '';

  if (!subject) {
    throw new AppError(
      'Authenticated customer identity is required.',
      401,
      'CUSTOMER_IDENTITY_REQUIRED'
    );
  }

  const result =
    await LIST_CUSTOMER_TICKETS_BY_AUTH0_SUBJECT(
      subject
    );

  const rows =
    result.recordset ??
    [];

  return rows.map(
    (
      row
    ) => ({
      /*
       * Base ticket information.
       *
       * mapTicket now also returns:
       *
       * coverImageUrl
       */
      ...mapTicket(
        row
      ),

      customerId:
        row.customerId,

      /*
       * Event object used by the Customer Frontend.
       *
       * We expose the same cover URL both at the
       * ticket root and inside event to make the
       * contract explicit and easier to consume.
       */
      event: {
        id:
          row.eventId,

        name:
          row.eventName,

        slug:
          row.eventSlug,

        coverImageUrl:
          row.coverImageUrl ??
          null,

        startsAt:
          row.eventStartsAt,

        endsAt:
          row.eventEndsAt,
      },

      purchasedAt:
        row.purchasedAt,
    })
  );
}