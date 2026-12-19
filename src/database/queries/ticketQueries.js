import sql from 'mssql';

import {
  connectDB,
} from '../../config/db.js';

/* =========================================================
 * ADMIN TICKETS
 * ======================================================= */

/**
 * Returns events available in the administrative
 * tickets module.
 *
 * GET /api/v1/admin/tickets/events
 */
export async function LIST_ADMIN_TICKET_EVENTS() {
  const pool =
    await connectDB();

  const request =
    pool.request();

  return request.query(`
    SELECT
      e.Id AS id,

      e.Name AS name,

      e.Slug AS slug,

      eventCover.CoverUrl AS coverImageUrl,

      e.StartsAt AS startsAt,

      e.EndsAt AS endsAt,

      e.CurrencyId AS currencyId,

      c.Code AS currencyCode,

      c.Symbol AS currencySymbol,

      COUNT(
        t.Id
      ) AS totalTickets,

      SUM(
        CASE
          WHEN t.Status = 'issued'
          THEN 1
          ELSE 0
        END
      ) AS issuedTickets,

      SUM(
        CASE
          WHEN t.Status = 'used'
          THEN 1
          ELSE 0
        END
      ) AS usedTickets,

      SUM(
        CASE
          WHEN t.Status = 'revoked'
          THEN 1
          ELSE 0
        END
      ) AS revokedTickets

    FROM dbo.Events e

    OUTER APPLY (
      SELECT TOP (1)
        ei.Url AS CoverUrl

      FROM dbo.EventImages ei

      WHERE
        ei.EventId = e.Id
        AND ei.Kind = 'cover'
        AND ei.IsActive = 1

      ORDER BY
        ei.SortOrder ASC,
        ei.CreatedAt DESC
    ) eventCover

    LEFT JOIN dbo.Currencies c
      ON c.Id = e.CurrencyId

    LEFT JOIN dbo.Tickets t
      ON t.EventId = e.Id
      AND t.IsDeleted = 0

    WHERE
      e.IsDeleted = 0

    GROUP BY
      e.Id,
      e.Name,
      e.Slug,
      eventCover.CoverUrl,
      e.StartsAt,
      e.EndsAt,
      e.CurrencyId,
      c.Code,
      c.Symbol

    ORDER BY
      e.StartsAt DESC,
      e.Name ASC;
  `);
}

/**
 * Returns administrative tickets.
 *
 * Optional filters:
 * - eventId
 * - status
 * - search
 *
 * GET /api/v1/admin/tickets
 */
export async function LIST_ADMIN_TICKETS({
  eventId = null,
  status = null,
  search = null,
} = {}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId || null
  );

  request.input(
    'status',
    sql.NVarChar(20),
    status || null
  );

  request.input(
    'search',
    sql.NVarChar(200),
    search || null
  );

  return request.query(`
    SELECT
      t.Id AS id,

      t.QRCode AS ticketCode,

      t.OrderId AS orderId,

      o.Code AS orderCode,

      t.OrderItemId AS orderItemId,

      t.EventId AS eventId,

      e.Name AS eventName,

      e.Slug AS eventSlug,

      eventCover.CoverUrl AS coverImageUrl,

      t.TierId AS tierId,

      t.TierNameSnapshot AS tierName,

      t.LocalityId AS localityId,

      l.Name AS localityName,

      t.SectionId AS sectionId,

      t.SectionNameSnapshot
        AS sectionName,

      t.SeatLabel AS seatLabel,

      t.RowLabel AS rowLabel,

      t.ColLabel AS colLabel,

      t.Status AS status,

      t.PriceCents AS priceCents,

      t.CurrencyId AS currencyId,

      c.Code AS currencyCode,

      c.Symbol AS currencySymbol,

      t.IssuedAt AS issuedAt,

      t.UsedAt AS usedAt,

      t.RevokedAt AS revokedAt,

      t.CreatedAt AS createdAt,

      t.UpdatedAt AS updatedAt

    FROM dbo.Tickets t

    INNER JOIN dbo.Events e
      ON e.Id = t.EventId

    INNER JOIN dbo.Orders o
      ON o.Id = t.OrderId

    OUTER APPLY (
      SELECT TOP (1)
        ei.Url AS CoverUrl

      FROM dbo.EventImages ei

      WHERE
        ei.EventId = e.Id
        AND ei.Kind = 'cover'
        AND ei.IsActive = 1

      ORDER BY
        ei.SortOrder ASC,
        ei.CreatedAt DESC
    ) eventCover

    LEFT JOIN dbo.Currencies c
      ON c.Id = t.CurrencyId

    LEFT JOIN dbo.Localities l
      ON l.Id = t.LocalityId

    WHERE
      t.IsDeleted = 0

      AND (
        @eventId IS NULL
        OR t.EventId = @eventId
      )

      AND (
        @status IS NULL
        OR t.Status = @status
      )

      AND (
        @search IS NULL

        OR t.QRCode LIKE
          '%' + @search + '%'

        OR o.Code LIKE
          '%' + @search + '%'

        OR e.Name LIKE
          '%' + @search + '%'

        OR t.TierNameSnapshot LIKE
          '%' + @search + '%'

        OR l.Name LIKE
          '%' + @search + '%'

        OR t.SectionNameSnapshot LIKE
          '%' + @search + '%'

        OR t.SeatLabel LIKE
          '%' + @search + '%'
      )

    ORDER BY
      t.IssuedAt DESC,
      t.CreatedAt DESC;
  `);
}

/**
 * Returns one administrative ticket by id.
 *
 * GET /api/v1/admin/tickets/:ticketId
 */
export async function GET_ADMIN_TICKET_BY_ID(
  ticketId
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'ticketId',
    sql.UniqueIdentifier,
    ticketId
  );

  const result =
    await request.query(`
      SELECT
        t.Id AS id,

        t.QRCode AS ticketCode,

        t.OrderId AS orderId,

        o.Code AS orderCode,

        t.OrderItemId AS orderItemId,

        t.EventId AS eventId,

        e.Name AS eventName,

        e.Slug AS eventSlug,

        eventCover.CoverUrl AS coverImageUrl,

        t.TierId AS tierId,

        t.TierNameSnapshot
          AS tierName,

        t.LocalityId AS localityId,

        l.Name AS localityName,

        t.SectionId AS sectionId,

        t.SectionNameSnapshot
          AS sectionName,

        t.SeatLabel AS seatLabel,

        t.RowLabel AS rowLabel,

        t.ColLabel AS colLabel,

        t.Status AS status,

        t.PriceCents AS priceCents,

        t.CurrencyId AS currencyId,

        c.Code AS currencyCode,

        c.Symbol AS currencySymbol,

        t.IssuedAt AS issuedAt,

        t.UsedAt AS usedAt,

        t.RevokedAt AS revokedAt,

        t.CreatedAt AS createdAt,

        t.UpdatedAt AS updatedAt,

        o.OrderStatusId AS orderStatusId,

        os.Code AS orderStatusCode,

        os.Name AS orderStatusName,

        o.PaymentProvider AS paymentProvider,

        o.PaymentIntentId AS paymentIntentId,

        o.PaymentMethod AS paymentMethod,

        o.SourceChannel AS sourceChannel,

        o.PaidAt AS paidAt

      FROM dbo.Tickets t

      INNER JOIN dbo.Events e
        ON e.Id = t.EventId

      INNER JOIN dbo.Orders o
        ON o.Id = t.OrderId

      INNER JOIN dbo.OrderStatuses os
        ON os.Id = o.OrderStatusId

      OUTER APPLY (
        SELECT TOP (1)
          ei.Url AS CoverUrl

        FROM dbo.EventImages ei

        WHERE
          ei.EventId = e.Id
          AND ei.Kind = 'cover'
          AND ei.IsActive = 1

        ORDER BY
          ei.SortOrder ASC,
          ei.CreatedAt DESC
      ) eventCover

      LEFT JOIN dbo.Currencies c
        ON c.Id = t.CurrencyId

      LEFT JOIN dbo.Localities l
        ON l.Id = t.LocalityId

      WHERE
        t.Id = @ticketId
        AND t.IsDeleted = 0;
    `);

  if (
    !result.recordset.length
  ) {
    return null;
  }

  return result.recordset[0];
}

/* =========================================================
 * CUSTOMER TICKETS
 * ======================================================= */

/**
 * Returns all tickets CURRENTLY owned by the Customer
 * associated with the trusted Auth0 subject.
 *
 * IMPORTANT:
 *
 * Tickets.CustomerId represents the CURRENT OWNER.
 *
 * Orders.CustomerId represents the ORIGINAL PURCHASER
 * and therefore must NOT be used to determine current
 * ticket ownership.
 *
 * After a transfer:
 *
 * Orders.CustomerId  -> remains original purchaser
 * Tickets.CustomerId -> becomes recipient Customer
 *
 * The Auth0 subject must come from trusted
 * server-side authentication.
 *
 * CustomerId is intentionally NOT received
 * from the browser.
 */
export async function LIST_CUSTOMER_TICKETS_BY_AUTH0_SUBJECT(
  auth0Subject
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'auth0Subject',
    sql.NVarChar(200),
    auth0Subject
  );

  return request.query(`
    SELECT
      t.Id AS id,

      t.CustomerId AS customerId,

      t.QRCode AS ticketCode,

      t.OrderId AS orderId,

      o.Code AS orderCode,

      t.OrderItemId AS orderItemId,

      t.EventId AS eventId,

      e.Name AS eventName,

      e.Slug AS eventSlug,

      eventCover.CoverUrl AS coverImageUrl,

      e.StartsAt AS eventStartsAt,

      e.EndsAt AS eventEndsAt,

      t.TierId AS tierId,

      t.TierNameSnapshot AS tierName,

      t.LocalityId AS localityId,

      l.Name AS localityName,

      t.SectionId AS sectionId,

      t.SectionNameSnapshot
        AS sectionName,

      t.SeatLabel AS seatLabel,

      t.RowLabel AS rowLabel,

      t.ColLabel AS colLabel,

      t.Status AS status,

      t.PriceCents AS priceCents,

      t.CurrencyId AS currencyId,

      currency.Code AS currencyCode,

      currency.Symbol AS currencySymbol,

      t.IssuedAt AS issuedAt,

      t.UsedAt AS usedAt,

      t.RevokedAt AS revokedAt,

      t.CreatedAt AS createdAt,

      t.UpdatedAt AS updatedAt,

      /*
       * PaidAt belongs to the original Order.
       * It remains useful as the original
       * purchase date even after transfer.
       */
      o.PaidAt AS purchasedAt,

      customer.Id AS customerResolvedId,

      customer.Email AS customerEmail,

      customer.FullName AS customerFullName,

      customer.Auth0Subject AS auth0Subject

    FROM dbo.Customers customer

    /*
     * CURRENT OWNERSHIP:
     *
     * This is the authoritative relationship
     * for "Mis entradas".
     */
    INNER JOIN dbo.Tickets t
      ON t.CustomerId =
        customer.Id

      AND t.IsDeleted = 0

    /*
     * IMPORTANT:
     *
     * Do NOT require:
     *
     * o.CustomerId = customer.Id
     *
     * because Orders.CustomerId belongs to the
     * original purchaser and does not change
     * when a ticket is transferred.
     */
    INNER JOIN dbo.Orders o
      ON o.Id =
        t.OrderId

    INNER JOIN dbo.Events e
      ON e.Id =
        t.EventId

      AND e.IsDeleted = 0

    /*
     * Use the same cover source as BackOffice:
     * dbo.EventImages.
     */
    OUTER APPLY (
      SELECT TOP (1)
        ei.Url AS CoverUrl

      FROM dbo.EventImages ei

      WHERE
        ei.EventId = e.Id

        AND ei.Kind = 'cover'

        AND ei.IsActive = 1

      ORDER BY
        ei.SortOrder ASC,
        ei.CreatedAt DESC
    ) eventCover

    LEFT JOIN dbo.Currencies currency
      ON currency.Id =
        t.CurrencyId

    LEFT JOIN dbo.Localities l
      ON l.Id =
        t.LocalityId

    WHERE
      /*
       * Trusted Auth0 subject resolves the
       * authenticated Customer.
       */
      customer.Auth0Subject =
        @auth0Subject

      AND customer.IsDeleted = 0

    ORDER BY
      CASE
        WHEN t.Status = 'issued'
        THEN 0

        WHEN t.Status = 'used'
        THEN 1

        WHEN t.Status = 'revoked'
        THEN 2

        ELSE 3
      END,

      e.StartsAt ASC,

      t.IssuedAt DESC;
  `);
}