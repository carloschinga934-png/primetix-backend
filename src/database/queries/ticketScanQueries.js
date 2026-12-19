import sql from 'mssql';

import {
  connectDB,
} from '../../config/db.js';

/* =========================================================
 * TICKET SCANS
 * ======================================================= */

/**
 * Validates one scanned QR code and registers
 * the scan attempt.
 *
 * Flow:
 *
 * issued  -> valid
 * used    -> already_used
 * revoked -> revoked
 * missing -> invalid
 *
 * When a ticket is valid, its status changes
 * from issued to used and UsedAt is set.
 *
 * Every scan attempt is registered in TicketScans.
 */
export async function VALIDATE_AND_REGISTER_TICKET_SCAN({
  qrCode,
  scannerUserId,
  gateName = null,
}) {
  const pool =
    await connectDB();

  const transaction =
    new sql.Transaction(
      pool
    );

  await transaction.begin(
    sql.ISOLATION_LEVEL
      .SERIALIZABLE
  );

  try {
    /* =====================================================
     * 1. FIND TICKET
     * =================================================== */

    const ticketRequest =
      new sql.Request(
        transaction
      );

    ticketRequest.input(
      'qrCode',
      sql.NVarChar(200),
      qrCode
    );

    const ticketResult =
      await ticketRequest.query(`
        SELECT TOP 1
          t.Id AS id,

          t.OrderId AS orderId,

          t.OrderItemId AS orderItemId,

          t.EventId AS eventId,

          e.Name AS eventName,

          e.Slug AS eventSlug,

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

          t.QRCode AS qrCode,

          t.Status AS status,

          t.PriceCents AS priceCents,

          t.CurrencyId AS currencyId,

          c.Code AS currencyCode,

          c.Symbol AS currencySymbol,

          t.IssuedAt AS issuedAt,

          t.UsedAt AS usedAt,

          t.RevokedAt AS revokedAt

        FROM dbo.Tickets t

        INNER JOIN dbo.Events e
          ON e.Id = t.EventId

        LEFT JOIN dbo.Localities l
          ON l.Id = t.LocalityId

        LEFT JOIN dbo.Currencies c
          ON c.Id = t.CurrencyId

        WHERE
          t.QRCode = @qrCode
          AND t.IsDeleted = 0;
      `);

    const ticket =
      ticketResult
        .recordset?.[0] ??
      null;

    /* =====================================================
     * 2. INVALID QR
     * =================================================== */

    if (!ticket) {
      const scanId =
        sql.UniqueIdentifier;

      const invalidRequest =
        new sql.Request(
          transaction
        );

      invalidRequest.input(
        'scannerUserId',
        sql.UniqueIdentifier,
        scannerUserId ||
          null
      );

      invalidRequest.input(
        'qrCode',
        sql.NVarChar(200),
        qrCode
      );

      invalidRequest.input(
        'gateName',
        sql.NVarChar(100),
        gateName ||
          null
      );

      invalidRequest.input(
        'result',
        sql.NVarChar(30),
        'invalid'
      );

      invalidRequest.input(
        'errorCode',
        sql.NVarChar(100),
        'TICKET_NOT_FOUND'
      );

      invalidRequest.input(
        'errorMessage',
        sql.NVarChar(500),
        'Ticket not found.'
      );

      const invalidResult =
        await invalidRequest
          .query(`
            INSERT INTO dbo.TicketScans (
              TicketId,
              EventId,
              ScannerUserId,
              QRCodeSnapshot,
              Result,
              ErrorCode,
              ErrorMessage,
              GateName,
              ScannedAt,
              CreatedAt
            )
            OUTPUT
              inserted.Id AS scanId,
              inserted.ScannedAt
                AS scannedAt
            VALUES (
              NULL,
              NULL,
              @scannerUserId,
              @qrCode,
              @result,
              @errorCode,
              @errorMessage,
              @gateName,
              SYSUTCDATETIME(),
              SYSUTCDATETIME()
            );
          `);

      await transaction.commit();

      return {
        result:
          'invalid',

        valid:
          false,

        scanId:
          invalidResult
            .recordset?.[0]
            ?.scanId ??
          null,

        scannedAt:
          invalidResult
            .recordset?.[0]
            ?.scannedAt ??
          null,

        errorCode:
          'TICKET_NOT_FOUND',

        errorMessage:
          'Ticket not found.',

        ticket:
          null,
      };
    }

    /* =====================================================
     * 3. DETERMINE RESULT
     * =================================================== */

    let result =
      'error';

    let errorCode =
      null;

    let errorMessage =
      null;

    if (
      ticket.status ===
      'issued'
    ) {
      result =
        'valid';
    } else if (
      ticket.status ===
      'used'
    ) {
      result =
        'already_used';

      errorCode =
        'TICKET_ALREADY_USED';

      errorMessage =
        'Ticket has already been used.';
    } else if (
      ticket.status ===
      'revoked'
    ) {
      result =
        'revoked';

      errorCode =
        'TICKET_REVOKED';

      errorMessage =
        'Ticket has been revoked.';
    } else {
      result =
        'error';

      errorCode =
        'INVALID_TICKET_STATUS';

      errorMessage =
        `Unsupported ticket status: ${ticket.status}`;
    }

    /* =====================================================
     * 4. MARK VALID TICKET AS USED
     * =================================================== */

    let usedAt =
      ticket.usedAt ??
      null;

    if (
      result ===
      'valid'
    ) {
      const updateRequest =
        new sql.Request(
          transaction
        );

      updateRequest.input(
        'ticketId',
        sql.UniqueIdentifier,
        ticket.id
      );

      const updateResult =
        await updateRequest
          .query(`
            UPDATE dbo.Tickets

            SET
              Status = 'used',
              UsedAt = SYSUTCDATETIME(),
              UpdatedAt = SYSUTCDATETIME()

            OUTPUT
              inserted.UsedAt
                AS usedAt

            WHERE
              Id = @ticketId
              AND IsDeleted = 0
              AND Status = 'issued';
          `);

      const updated =
        updateResult
          .recordset?.[0] ??
        null;

      /*
       * SERIALIZABLE helps avoid two valid scans
       * for the same ticket, but we still check
       * the update result defensively.
       */
      if (!updated) {
        result =
          'already_used';

        errorCode =
          'TICKET_ALREADY_USED';

        errorMessage =
          'Ticket has already been used.';

        const currentRequest =
          new sql.Request(
            transaction
          );

        currentRequest.input(
          'ticketId',
          sql.UniqueIdentifier,
          ticket.id
        );

        const currentResult =
          await currentRequest.query(`
            SELECT
              UsedAt AS usedAt

            FROM dbo.Tickets

            WHERE
              Id = @ticketId;
          `);

        usedAt =
          currentResult
            .recordset?.[0]
            ?.usedAt ??
          null;
      } else {
        usedAt =
          updated.usedAt;
      }
    }

    /* =====================================================
     * 5. REGISTER SCAN
     * =================================================== */

    const scanRequest =
      new sql.Request(
        transaction
      );

    scanRequest.input(
      'ticketId',
      sql.UniqueIdentifier,
      ticket.id
    );

    scanRequest.input(
      'eventId',
      sql.UniqueIdentifier,
      ticket.eventId
    );

    scanRequest.input(
      'scannerUserId',
      sql.UniqueIdentifier,
      scannerUserId ||
        null
    );

    scanRequest.input(
      'qrCode',
      sql.NVarChar(200),
      qrCode
    );

    scanRequest.input(
      'result',
      sql.NVarChar(30),
      result
    );

    scanRequest.input(
      'errorCode',
      sql.NVarChar(100),
      errorCode
    );

    scanRequest.input(
      'errorMessage',
      sql.NVarChar(500),
      errorMessage
    );

    scanRequest.input(
      'gateName',
      sql.NVarChar(100),
      gateName ||
        null
    );

    const scanResult =
      await scanRequest.query(`
        INSERT INTO dbo.TicketScans (
          TicketId,
          EventId,
          ScannerUserId,
          QRCodeSnapshot,
          Result,
          ErrorCode,
          ErrorMessage,
          GateName,
          ScannedAt,
          CreatedAt
        )

        OUTPUT
          inserted.Id AS scanId,

          inserted.ScannedAt
            AS scannedAt

        VALUES (
          @ticketId,
          @eventId,
          @scannerUserId,
          @qrCode,
          @result,
          @errorCode,
          @errorMessage,
          @gateName,
          SYSUTCDATETIME(),
          SYSUTCDATETIME()
        );
      `);

    await transaction.commit();

    return {
      result,

      valid:
        result ===
        'valid',

      scanId:
        scanResult
          .recordset?.[0]
          ?.scanId ??
        null,

      scannedAt:
        scanResult
          .recordset?.[0]
          ?.scannedAt ??
        null,

      errorCode,

      errorMessage,

      ticket: {
        id:
          ticket.id,

        orderId:
          ticket.orderId,

        orderItemId:
          ticket.orderItemId,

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

        qrCode:
          ticket.qrCode,

        status:
          result ===
            'valid'
            ? 'used'
            : ticket.status,

        priceCents:
          ticket.priceCents,

        currencyId:
          ticket.currencyId,

        currencyCode:
          ticket.currencyCode,

        currencySymbol:
          ticket.currencySymbol,

        issuedAt:
          ticket.issuedAt,

        usedAt,

        revokedAt:
          ticket.revokedAt,
      },
    };
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {
      // Best effort rollback.
    }

    throw error;
  }
}

/* =========================================================
 * EVENTS
 * ======================================================= */

/**
 * Returns events for the administrative
 * ticket scans screen.
 *
 * GET /api/v1/admin/ticket-scans/events
 */
export async function LIST_ADMIN_TICKET_SCAN_EVENTS() {
  const pool =
    await connectDB();

  return pool
    .request()
    .query(`
      SELECT
        e.Id AS id,

        e.Name AS name,

        e.Slug AS slug,

        e.StartsAt AS startsAt,

        e.EndsAt AS endsAt,

        COUNT(
          ts.Id
        ) AS totalScans,

        SUM(
          CASE
            WHEN ts.Result = 'valid'
            THEN 1
            ELSE 0
          END
        ) AS validScans,

        SUM(
          CASE
            WHEN ts.Result = 'already_used'
            THEN 1
            ELSE 0
          END
        ) AS alreadyUsedScans,

        SUM(
          CASE
            WHEN ts.Result = 'revoked'
            THEN 1
            ELSE 0
          END
        ) AS revokedScans,

        SUM(
          CASE
            WHEN ts.Result IN (
              'invalid',
              'error'
            )
            THEN 1
            ELSE 0
          END
        ) AS errorScans

      FROM dbo.Events e

      LEFT JOIN dbo.TicketScans ts
        ON ts.EventId = e.Id

      WHERE
        e.IsDeleted = 0

      GROUP BY
        e.Id,
        e.Name,
        e.Slug,
        e.StartsAt,
        e.EndsAt

      ORDER BY
        e.StartsAt DESC,
        e.Name ASC;
    `);
}

/* =========================================================
 * LIST SCANS
 * ======================================================= */

/**
 * Returns scan history.
 *
 * Optional filters:
 * - eventId
 * - result
 * - search
 *
 * GET /api/v1/admin/ticket-scans
 */
export async function LIST_ADMIN_TICKET_SCANS({
  eventId = null,
  result = null,
  search = null,
} = {}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId ||
      null
  );

  request.input(
    'result',
    sql.NVarChar(30),
    result ||
      null
  );

  request.input(
    'search',
    sql.NVarChar(200),
    search ||
      null
  );

  return request.query(`
    SELECT
      ts.Id AS id,

      ts.TicketId AS ticketId,

      ts.EventId AS eventId,

      e.Name AS eventName,

      e.Slug AS eventSlug,

      ts.ScannerUserId
        AS scannerUserId,

      au.FullName
        AS scannerName,

      au.Email
        AS scannerEmail,

      r.Code
        AS scannerRoleCode,

      r.Name
        AS scannerRoleName,

      ts.QRCodeSnapshot
        AS ticketCode,

      ts.Result
        AS result,

      ts.ErrorCode
        AS errorCode,

      ts.ErrorMessage
        AS errorMessage,

      ts.GateName
        AS gateName,

      ts.ScannedAt
        AS scannedAt,

      ts.CreatedAt
        AS createdAt,

      t.Status
        AS ticketStatus,

      t.TierNameSnapshot
        AS tierName,

      t.LocalityId
        AS localityId,

      l.Name
        AS localityName,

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

      t.OrderId
        AS orderId,

      o.Code
        AS orderCode

    FROM dbo.TicketScans ts

    LEFT JOIN dbo.Tickets t
      ON t.Id = ts.TicketId

    LEFT JOIN dbo.Events e
      ON e.Id = ts.EventId

    LEFT JOIN dbo.AdminUsers au
      ON au.Id = ts.ScannerUserId

    LEFT JOIN dbo.Roles r
      ON r.Id = au.RoleId

    LEFT JOIN dbo.Localities l
      ON l.Id = t.LocalityId

    LEFT JOIN dbo.Orders o
      ON o.Id = t.OrderId

    WHERE
      (
        @eventId IS NULL
        OR ts.EventId = @eventId
      )

      AND (
        @result IS NULL
        OR ts.Result = @result
      )

      AND (
        @search IS NULL

        OR ts.QRCodeSnapshot LIKE
          '%' + @search + '%'

        OR e.Name LIKE
          '%' + @search + '%'

        OR au.FullName LIKE
          '%' + @search + '%'

        OR au.Email LIKE
          '%' + @search + '%'

        OR ts.GateName LIKE
          '%' + @search + '%'

        OR t.TierNameSnapshot LIKE
          '%' + @search + '%'

        OR l.Name LIKE
          '%' + @search + '%'

        OR t.SectionNameSnapshot LIKE
          '%' + @search + '%'

        OR t.SeatLabel LIKE
          '%' + @search + '%'

        OR o.Code LIKE
          '%' + @search + '%'
      )

    ORDER BY
      ts.ScannedAt DESC,
      ts.CreatedAt DESC;
  `);
}

/* =========================================================
 * DETAIL
 * ======================================================= */

/**
 * Returns one scan by id.
 */
export async function GET_ADMIN_TICKET_SCAN_BY_ID(
  scanId
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'scanId',
    sql.UniqueIdentifier,
    scanId
  );

  const result =
    await request.query(`
      SELECT
        ts.Id AS id,

        ts.TicketId AS ticketId,

        ts.EventId AS eventId,

        e.Name AS eventName,

        e.Slug AS eventSlug,

        ts.ScannerUserId
          AS scannerUserId,

        au.FullName
          AS scannerName,

        au.Email
          AS scannerEmail,

        r.Code
          AS scannerRoleCode,

        r.Name
          AS scannerRoleName,

        ts.QRCodeSnapshot
          AS ticketCode,

        ts.Result
          AS result,

        ts.ErrorCode
          AS errorCode,

        ts.ErrorMessage
          AS errorMessage,

        ts.GateName
          AS gateName,

        ts.ScannedAt
          AS scannedAt,

        ts.CreatedAt
          AS createdAt,

        t.Status
          AS ticketStatus,

        t.TierId
          AS tierId,

        t.TierNameSnapshot
          AS tierName,

        t.LocalityId
          AS localityId,

        l.Name
          AS localityName,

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

        t.OrderId
          AS orderId,

        o.Code
          AS orderCode,

        t.PriceCents
          AS priceCents,

        t.CurrencyId
          AS currencyId,

        c.Code
          AS currencyCode,

        c.Symbol
          AS currencySymbol,

        t.IssuedAt
          AS issuedAt,

        t.UsedAt
          AS usedAt,

        t.RevokedAt
          AS revokedAt

      FROM dbo.TicketScans ts

      LEFT JOIN dbo.Tickets t
        ON t.Id = ts.TicketId

      LEFT JOIN dbo.Events e
        ON e.Id = ts.EventId

      LEFT JOIN dbo.AdminUsers au
        ON au.Id = ts.ScannerUserId

      LEFT JOIN dbo.Roles r
        ON r.Id = au.RoleId

      LEFT JOIN dbo.Localities l
        ON l.Id = t.LocalityId

      LEFT JOIN dbo.Orders o
        ON o.Id = t.OrderId

      LEFT JOIN dbo.Currencies c
        ON c.Id = t.CurrencyId

      WHERE
        ts.Id = @scanId;
    `);

  if (
    !result.recordset.length
  ) {
    return null;
  }

  return result.recordset[0];
}