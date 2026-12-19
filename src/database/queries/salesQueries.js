import sql from 'mssql';

import {
  connectDB,
} from '../../config/db.js';

/**
 * =========================================================
 * ADMIN SALES
 * =========================================================
 *
 * Data source:
 * - Orders
 * - OrderItems
 * - OrderStatuses
 * - Events
 * - Currencies
 * - Tickets
 */

/**
 * Returns events that can be used by the
 * administrative sales screen.
 *
 * GET /api/v1/admin/sales/events
 */
export async function LIST_ADMIN_SALES_EVENTS() {
  const pool =
    await connectDB();

  const request =
    pool.request();

  return request.query(`
    SELECT
      e.Id AS id,
      e.Name AS name,
      e.Slug AS slug,

      e.StartsAt AS startsAt,
      e.EndsAt AS endsAt,

      e.CurrencyId AS currencyId,

      c.Code AS currencyCode,
      c.Symbol AS currencySymbol,

      COUNT(
        DISTINCT CASE
          WHEN os.Code = 'paid'
          THEN o.Id
        END
      ) AS paidOrders,

      COALESCE(
        SUM(
          CASE
            WHEN os.Code = 'paid'
            THEN o.TotalCents
            ELSE 0
          END
        ),
        0
      ) AS totalSalesCents

    FROM dbo.Events e

    LEFT JOIN dbo.Currencies c
      ON c.Id = e.CurrencyId

    LEFT JOIN dbo.Orders o
      ON o.EventId = e.Id
      AND o.IsDeleted = 0

    LEFT JOIN dbo.OrderStatuses os
      ON os.Id = o.OrderStatusId

    WHERE
      e.IsDeleted = 0

    GROUP BY
      e.Id,
      e.Name,
      e.Slug,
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
 * Returns administrative sales/orders.
 *
 * Optional filters:
 * - eventId
 * - status
 * - search
 *
 * GET /api/v1/admin/sales
 */
export async function LIST_ADMIN_SALES({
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
    sql.NVarChar(50),
    status || null
  );

  request.input(
    'search',
    sql.NVarChar(200),
    search || null
  );

  return request.query(`
    SELECT
      o.Id AS id,
      o.Code AS code,

      o.EventId AS eventId,
      e.Name AS eventName,
      e.Slug AS eventSlug,

      o.OrderStatusId AS orderStatusId,
      os.Code AS statusCode,
      os.Name AS statusName,

      o.CurrencyId AS currencyId,
      c.Code AS currencyCode,
      c.Symbol AS currencySymbol,

      o.SubtotalCents AS subtotalCents,
      o.DiscountCents AS discountCents,
      o.FeeCents AS feeCents,
      o.TaxCents AS taxCents,
      o.TotalCents AS totalCents,

      o.SourceChannel AS sourceChannel,

      o.PaymentProvider AS paymentProvider,
      o.PaymentIntentId AS paymentIntentId,
      o.PaymentMethod AS paymentMethod,

      o.MetadataJson AS metadataJson,

      o.PlacedAt AS placedAt,
      o.ConfirmedAt AS confirmedAt,
      o.PaidAt AS paidAt,
      o.ExpiresAt AS expiresAt,

      o.CreatedAt AS createdAt,
      o.UpdatedAt AS updatedAt,

      COALESCE(
        (
          SELECT
            COUNT(*)

          FROM dbo.Tickets t

          WHERE
            t.OrderId = o.Id
            AND t.IsDeleted = 0
        ),
        0
      ) AS ticketQuantity

    FROM dbo.Orders o

    INNER JOIN dbo.Events e
      ON e.Id = o.EventId

    INNER JOIN dbo.OrderStatuses os
      ON os.Id = o.OrderStatusId

    LEFT JOIN dbo.Currencies c
      ON c.Id = o.CurrencyId

    WHERE
      o.IsDeleted = 0

      AND (
        @eventId IS NULL
        OR o.EventId = @eventId
      )

      AND (
        @status IS NULL
        OR os.Code = @status
      )

      AND (
        @search IS NULL

        OR o.Code LIKE
          '%' + @search + '%'

        OR e.Name LIKE
          '%' + @search + '%'

        OR o.PaymentIntentId LIKE
          '%' + @search + '%'

        OR o.MetadataJson LIKE
          '%' + @search + '%'
      )

    ORDER BY
      COALESCE(
        o.PaidAt,
        o.PlacedAt,
        o.CreatedAt
      ) DESC;
  `);
}

/**
 * Returns one administrative sale/order
 * including:
 *
 * - order data
 * - order items
 * - emitted tickets
 *
 * GET /api/v1/admin/sales/:saleId
 */
export async function GET_ADMIN_SALE_BY_ID(
  saleId
) {
  const pool =
    await connectDB();

  /* =======================================================
   * ORDER
   * ===================================================== */

  const orderRequest =
    pool.request();

  orderRequest.input(
    'saleId',
    sql.UniqueIdentifier,
    saleId
  );

  const orderResult =
    await orderRequest.query(`
      SELECT
        o.Id AS id,
        o.Code AS code,

        o.EventId AS eventId,
        e.Name AS eventName,
        e.Slug AS eventSlug,

        o.OrderStatusId AS orderStatusId,
        os.Code AS statusCode,
        os.Name AS statusName,
        os.Description AS statusDescription,

        o.CurrencyId AS currencyId,
        c.Code AS currencyCode,
        c.Symbol AS currencySymbol,

        o.SubtotalCents AS subtotalCents,
        o.DiscountCents AS discountCents,
        o.FeeCents AS feeCents,
        o.TaxCents AS taxCents,
        o.TotalCents AS totalCents,

        o.SourceChannel AS sourceChannel,

        o.PaymentProvider AS paymentProvider,
        o.PaymentIntentId AS paymentIntentId,
        o.PaymentMethod AS paymentMethod,

        o.MetadataJson AS metadataJson,
        o.Notes AS notes,

        o.PlacedAt AS placedAt,
        o.ConfirmedAt AS confirmedAt,
        o.PaidAt AS paidAt,
        o.ExpiresAt AS expiresAt,

        o.CreatedAt AS createdAt,
        o.UpdatedAt AS updatedAt

      FROM dbo.Orders o

      INNER JOIN dbo.Events e
        ON e.Id = o.EventId

      INNER JOIN dbo.OrderStatuses os
        ON os.Id = o.OrderStatusId

      LEFT JOIN dbo.Currencies c
        ON c.Id = o.CurrencyId

      WHERE
        o.Id = @saleId
        AND o.IsDeleted = 0;
    `);

  if (
    !orderResult.recordset.length
  ) {
    return null;
  }

  /* =======================================================
   * ORDER ITEMS
   * ===================================================== */

  const itemsRequest =
    pool.request();

  itemsRequest.input(
    'saleId',
    sql.UniqueIdentifier,
    saleId
  );

  const itemsResult =
    await itemsRequest.query(`
      SELECT
        oi.Id AS id,

        oi.SectionTypeId AS sectionTypeId,
        oi.SectionId AS sectionId,

        oi.SectionNameSnapshot
          AS sectionName,

        oi.SectionColorSnapshot
          AS sectionColor,

        oi.Quantity AS quantity,

        oi.SeatIdsJson
          AS seatIdsJson,

        oi.SeatLabels
          AS seatLabels,

        oi.UnitPriceCents
          AS unitPriceCents,

        oi.SubtotalCents
          AS subtotalCents,

        oi.TierId
          AS tierId,

        oi.TierNameSnapshot
          AS tierName,

        oi.TierCodeSnapshot
          AS tierCode,

        oi.CreatedAt
          AS createdAt

      FROM dbo.OrderItems oi

      WHERE
        oi.OrderId = @saleId

      ORDER BY
        oi.CreatedAt ASC,
        oi.Id ASC;
    `);

  /* =======================================================
   * TICKETS
   * ===================================================== */

  const ticketsRequest =
    pool.request();

  ticketsRequest.input(
    'saleId',
    sql.UniqueIdentifier,
    saleId
  );

  const ticketsResult =
    await ticketsRequest.query(`
      SELECT
        t.Id AS id,

        t.QRCode AS code,

        t.OrderItemId
          AS orderItemId,

        oi.SectionTypeId
          AS sectionTypeId,

        t.EventId
          AS eventId,

        t.TierId
          AS tierId,

        t.TierNameSnapshot
          AS tierName,

        t.LocalityId
          AS localityId,

        t.SectionId
          AS sectionId,

        t.SectionNameSnapshot
          AS sectionName,

        t.SeatLabel
          AS seatLabel,

        t.RowLabel
          AS rowLabel,

        t.ColLabel
          AS colLabel,

        t.PriceCents
          AS priceCents,

        t.CurrencyId
          AS currencyId,

        c.Code
          AS currencyCode,

        c.Symbol
          AS currencySymbol,

        t.Status
          AS status,

        t.IssuedAt
          AS issuedAt,

        t.UsedAt
          AS usedAt,

        t.RevokedAt
          AS revokedAt,

        t.CreatedAt
          AS createdAt,

        t.UpdatedAt
          AS updatedAt

      FROM dbo.Tickets t

      LEFT JOIN dbo.OrderItems oi
        ON oi.Id = t.OrderItemId

      LEFT JOIN dbo.Currencies c
        ON c.Id = t.CurrencyId

      WHERE
        t.OrderId = @saleId
        AND t.IsDeleted = 0

      ORDER BY
        t.CreatedAt ASC,
        t.Id ASC;
    `);

  return {
    order:
      orderResult.recordset[0],

    items:
      itemsResult.recordset,

    tickets:
      ticketsResult.recordset,
  };
}

/**
 * Cancels an administrative sale/order and
 * revokes its active tickets in one transaction.
 *
 * PATCH /api/v1/admin/sales/:saleId/cancel
 */
export async function CANCEL_ADMIN_SALE(
  saleId
) {
  const pool =
    await connectDB();

  const transaction =
    new sql.Transaction(pool);

  let transactionStarted =
    false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted =
      true;

    /* =====================================================
     * 1. LOCK AND LOAD ORDER
     * =================================================== */

    const orderRequest =
      new sql.Request(
        transaction
      );

    orderRequest.input(
      'saleId',
      sql.UniqueIdentifier,
      saleId
    );

    const orderResult =
      await orderRequest.query(`
        SELECT
          o.Id AS id,
          o.Code AS code,
          o.OrderStatusId
            AS orderStatusId,

          os.Code
            AS statusCode,

          os.Name
            AS statusName

        FROM dbo.Orders o
          WITH (
            UPDLOCK,
            HOLDLOCK
          )

        INNER JOIN dbo.OrderStatuses os
          ON os.Id =
            o.OrderStatusId

        WHERE
          o.Id = @saleId
          AND o.IsDeleted = 0;
      `);

    if (
      !orderResult
        .recordset
        .length
    ) {
      await transaction.rollback();

      transactionStarted =
        false;

      return {
        status:
          'not_found',
      };
    }

    const order =
      orderResult.recordset[0];

    const currentStatus =
      String(
        order.statusCode ??
        ''
      )
        .trim()
        .toLowerCase();

    /* =====================================================
     * 2. TERMINAL STATE VALIDATIONS
     * =================================================== */

    if (
      currentStatus ===
      'cancelled'
    ) {
      await transaction.rollback();

      transactionStarted =
        false;

      return {
        status:
          'already_cancelled',

        order,
      };
    }

    if (
      currentStatus ===
      'refunded'
    ) {
      await transaction.rollback();

      transactionStarted =
        false;

      return {
        status:
          'already_refunded',

        order,
      };
    }

    /* =====================================================
     * 3. DO NOT CANCEL IF A TICKET WAS ALREADY USED
     * =================================================== */

    const usedTicketsRequest =
      new sql.Request(
        transaction
      );

    usedTicketsRequest.input(
      'saleId',
      sql.UniqueIdentifier,
      saleId
    );

    const usedTicketsResult =
      await usedTicketsRequest
        .query(`
          SELECT
            COUNT(*) AS usedTickets

          FROM dbo.Tickets t
            WITH (
              UPDLOCK,
              HOLDLOCK
            )

          WHERE
            t.OrderId = @saleId
            AND t.IsDeleted = 0

            AND (
              t.Status = 'used'
              OR t.UsedAt IS NOT NULL
            );
        `);

    const usedTickets =
      Number(
        usedTicketsResult
          .recordset?.[0]
          ?.usedTickets
      ) || 0;

    if (
      usedTickets > 0
    ) {
      await transaction.rollback();

      transactionStarted =
        false;

      return {
        status:
          'used_tickets',

        usedTickets,
        order,
      };
    }

    /* =====================================================
     * 4. GET CANCELLED STATUS
     * =================================================== */

    const statusRequest =
      new sql.Request(
        transaction
      );

    const statusResult =
      await statusRequest.query(`
        SELECT TOP (1)
          os.Id AS id,
          os.Code AS code,
          os.Name AS name

        FROM dbo.OrderStatuses os

        WHERE
          os.Code = 'cancelled';
      `);

    if (
      !statusResult
        .recordset
        .length
    ) {
      throw new Error(
        'Cancelled order status is not configured'
      );
    }

    const cancelledStatusId =
      Number(
        statusResult
          .recordset[0]
          .id
      );

    /* =====================================================
     * 5. CANCEL ORDER
     * =================================================== */

    const cancelOrderRequest =
      new sql.Request(
        transaction
      );

    cancelOrderRequest.input(
      'saleId',
      sql.UniqueIdentifier,
      saleId
    );

    cancelOrderRequest.input(
      'cancelledStatusId',
      sql.Int,
      cancelledStatusId
    );

    const cancelOrderResult =
      await cancelOrderRequest
        .query(`
          UPDATE dbo.Orders

          SET
            OrderStatusId =
              @cancelledStatusId,

            UpdatedAt =
              SYSUTCDATETIME()

          WHERE
            Id = @saleId
            AND IsDeleted = 0;
        `);

    const updatedOrders =
      Array.isArray(
        cancelOrderResult
          .rowsAffected
      )
        ? Number(
            cancelOrderResult
              .rowsAffected[0] ??
            0
          )
        : Number(
            cancelOrderResult
              .rowsAffected ??
            0
          );

    if (
      updatedOrders !== 1
    ) {
      throw new Error(
        'Sale could not be cancelled'
      );
    }

    /* =====================================================
     * 6. REVOKE ACTIVE TICKETS
     * =================================================== */

    const revokeTicketsRequest =
      new sql.Request(
        transaction
      );

    revokeTicketsRequest.input(
      'saleId',
      sql.UniqueIdentifier,
      saleId
    );

    const revokeTicketsResult =
      await revokeTicketsRequest
        .query(`
          UPDATE dbo.Tickets

          SET
            Status = 'revoked',

            RevokedAt =
              COALESCE(
                RevokedAt,
                SYSUTCDATETIME()
              ),

            UpdatedAt =
              SYSUTCDATETIME()

          WHERE
            OrderId = @saleId

            AND IsDeleted = 0

            AND Status NOT IN (
              'revoked',
              'refunded'
            )

            AND UsedAt IS NULL;
        `);

    const revokedTickets =
      Array.isArray(
        revokeTicketsResult
          .rowsAffected
      )
        ? Number(
            revokeTicketsResult
              .rowsAffected[0] ??
            0
          )
        : Number(
            revokeTicketsResult
              .rowsAffected ??
            0
          );

    /* =====================================================
     * 7. COMMIT
     * =================================================== */

    await transaction.commit();

    transactionStarted =
      false;

    return {
      status:
        'cancelled',

      saleId,

      saleCode:
        order.code,

      previousStatus:
        order.statusCode,

      newStatus:
        'cancelled',

      revokedTickets,
    };
  } catch (error) {
    if (
      transactionStarted
    ) {
      try {
        await transaction.rollback();
      } catch (
        rollbackError
      ) {
        console.error(
          'Sale cancellation rollback failed:',
          rollbackError
        );
      }
    }

    throw error;
  }
}