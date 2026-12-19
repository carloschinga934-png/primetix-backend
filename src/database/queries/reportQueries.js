import sql from 'mssql';

import {
  connectDB,
} from '../../config/db.js';

/* =========================================================
 * REPORTS
 * ======================================================= */

/**
 * Returns all data required by the administrative
 * reports dashboard.
 *
 * Optional filters:
 * - eventId
 * - dateFrom
 * - dateTo
 *
 * Result sets:
 *
 * 0 -> Events
 * 1 -> Summary
 * 2 -> Monthly sales
 * 3 -> Sales channels
 * 4 -> Scan summary
 * 5 -> Scan history
 * 6 -> Financial summary
 */
export async function GET_ADMIN_REPORTS({
  eventId = null,
  dateFrom = null,
  dateTo = null,
} = {}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  /* =======================================================
   * PARAMETERS
   * ===================================================== */

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId || null
  );

  request.input(
    'dateFrom',
    sql.DateTime2,
    dateFrom
      ? new Date(
          dateFrom
        )
      : null
  );

  request.input(
    'dateTo',
    sql.DateTime2,
    dateTo
      ? new Date(
          dateTo
        )
      : null
  );

  /* =======================================================
   * QUERY
   * ===================================================== */

  return request.query(`
    SET NOCOUNT ON;

    /* =====================================================
     * NORMALIZED DATE RANGE
     * =================================================== */

    DECLARE @dateToExclusive DATETIME2 =
      CASE
        WHEN @dateTo IS NULL
          THEN NULL

        ELSE DATEADD(
          DAY,
          1,
          CONVERT(
            DATE,
            @dateTo
          )
        )
      END;


    /* =====================================================
     * 1. EVENTS
     * =================================================== */

    SELECT
      e.Id AS id,

      e.Name AS name,

      e.Slug AS slug,

      e.StartsAt AS startsAt,

      e.EndsAt AS endsAt,

      COALESCE(
        e.CapacityOverride,
        e.TotalCapacity,
        e.TotalSeats,
        0
      ) AS capacity,

      e.CurrencyId AS currencyId,

      c.Code AS currencyCode,

      c.Symbol AS currencySymbol,

      e.EventStatusId AS eventStatusId,

      es.Code AS statusCode,

      es.Name AS statusName

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id =
        e.EventStatusId

    LEFT JOIN dbo.Currencies c
      ON c.Id =
        e.CurrencyId

    WHERE
      e.IsDeleted = 0

      AND (
        @eventId IS NULL
        OR e.Id =
          @eventId
      )

    ORDER BY
      e.StartsAt DESC,
      e.Name ASC;


    /* =====================================================
     * 2. GENERAL SUMMARY
     * =================================================== */

    ;WITH PaidOrders AS (
      SELECT
        o.Id,

        o.EventId,

        o.SubtotalCents,

        o.DiscountCents,

        o.FeeCents,

        o.TaxCents,

        o.TotalCents,

        o.SourceChannel,

        o.PaidAt

      FROM dbo.Orders o

      INNER JOIN dbo.OrderStatuses os
        ON os.Id =
          o.OrderStatusId

      WHERE
        o.IsDeleted = 0

        AND os.Code =
          'paid'

        AND (
          @eventId IS NULL
          OR o.EventId =
            @eventId
        )

        AND (
          @dateFrom IS NULL
          OR o.PaidAt >=
            @dateFrom
        )

        AND (
          @dateToExclusive IS NULL
          OR o.PaidAt <
            @dateToExclusive
        )
    ),

    TicketStats AS (
      SELECT
        COUNT(*) AS totalTickets,

        SUM(
          CASE
            WHEN
              t.Status = 'issued'
              AND t.RevokedAt IS NULL
            THEN 1
            ELSE 0
          END
        ) AS issuedTickets,

        SUM(
          CASE
            WHEN
              (
                t.Status = 'used'
                OR t.UsedAt IS NOT NULL
              )
              AND t.RevokedAt IS NULL
            THEN 1
            ELSE 0
          END
        ) AS usedTickets,

        SUM(
          CASE
            WHEN
              t.Status = 'revoked'
              OR t.RevokedAt IS NOT NULL
            THEN 1
            ELSE 0
          END
        ) AS revokedTickets

      FROM dbo.Tickets t

      WHERE
        t.IsDeleted = 0

        AND (
          @eventId IS NULL
          OR t.EventId =
            @eventId
        )

        AND (
          @dateFrom IS NULL
          OR t.IssuedAt >=
            @dateFrom
        )

        AND (
          @dateToExclusive IS NULL
          OR t.IssuedAt <
            @dateToExclusive
        )
    ),

    ScanStats AS (
      SELECT
        COUNT(*) AS totalScans,

        SUM(
          CASE
            WHEN ts.Result =
              'valid'
            THEN 1
            ELSE 0
          END
        ) AS validScans,

        SUM(
          CASE
            WHEN ts.Result =
              'already_used'
            THEN 1
            ELSE 0
          END
        ) AS alreadyUsedScans,

        SUM(
          CASE
            WHEN ts.Result =
              'revoked'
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

      FROM dbo.TicketScans ts

      WHERE
        (
          @eventId IS NULL
          OR ts.EventId =
            @eventId
        )

        AND (
          @dateFrom IS NULL
          OR ts.ScannedAt >=
            @dateFrom
        )

        AND (
          @dateToExclusive IS NULL
          OR ts.ScannedAt <
            @dateToExclusive
        )
    ),

    EventCapacity AS (
      SELECT
        COALESCE(
          SUM(
            COALESCE(
              e.CapacityOverride,
              e.TotalCapacity,
              e.TotalSeats,
              0
            )
          ),
          0
        ) AS capacity

      FROM dbo.Events e

      WHERE
        e.IsDeleted = 0

        AND (
          @eventId IS NULL
          OR e.Id =
            @eventId
        )
    )

    SELECT
      COUNT(
        po.Id
      ) AS paidOrders,

      COALESCE(
        SUM(
          po.SubtotalCents
        ),
        0
      ) AS subtotalCents,

      COALESCE(
        SUM(
          po.DiscountCents
        ),
        0
      ) AS discountCents,

      COALESCE(
        SUM(
          po.FeeCents
        ),
        0
      ) AS feeCents,

      COALESCE(
        SUM(
          po.TaxCents
        ),
        0
      ) AS taxCents,

      COALESCE(
        SUM(
          po.TotalCents
        ),
        0
      ) AS totalCents,

      COALESCE(
        ts.totalTickets,
        0
      ) AS totalTickets,

      COALESCE(
        ts.issuedTickets,
        0
      ) AS issuedTickets,

      COALESCE(
        ts.usedTickets,
        0
      ) AS usedTickets,

      COALESCE(
        ts.revokedTickets,
        0
      ) AS revokedTickets,

      COALESCE(
        ss.totalScans,
        0
      ) AS totalScans,

      COALESCE(
        ss.validScans,
        0
      ) AS validScans,

      COALESCE(
        ss.alreadyUsedScans,
        0
      ) AS alreadyUsedScans,

      COALESCE(
        ss.revokedScans,
        0
      ) AS revokedScans,

      COALESCE(
        ss.errorScans,
        0
      ) AS errorScans,

      COALESCE(
        ec.capacity,
        0
      ) AS capacity,

      CASE
        WHEN COALESCE(
          ec.capacity,
          0
        ) > 0

        THEN CAST(
          (
            CAST(
              COALESCE(
                ts.usedTickets,
                0
              )
              AS DECIMAL(18, 4)
            )
            /
            CAST(
              ec.capacity
              AS DECIMAL(18, 4)
            )
          ) * 100

          AS DECIMAL(10, 2)
        )

        ELSE 0
      END AS attendancePercent

    FROM PaidOrders po

    CROSS JOIN TicketStats ts

    CROSS JOIN ScanStats ss

    CROSS JOIN EventCapacity ec

    GROUP BY
      ts.totalTickets,
      ts.issuedTickets,
      ts.usedTickets,
      ts.revokedTickets,
      ss.totalScans,
      ss.validScans,
      ss.alreadyUsedScans,
      ss.revokedScans,
      ss.errorScans,
      ec.capacity;


    /* =====================================================
     * 3. MONTHLY SALES
     * =================================================== */

    ;WITH Months AS (
      SELECT
        DATEFROMPARTS(
          YEAR(
            GETDATE()
          ),
          MONTH(
            GETDATE()
          ),
          1
        ) AS MonthStart

      UNION ALL

      SELECT
        DATEADD(
          MONTH,
          -1,
          MonthStart
        )

      FROM Months

      WHERE
        MonthStart >
          DATEADD(
            MONTH,
            -11,
            DATEFROMPARTS(
              YEAR(
                GETDATE()
              ),
              MONTH(
                GETDATE()
              ),
              1
            )
          )
    )

    SELECT
      YEAR(
        m.MonthStart
      ) AS [year],

      MONTH(
        m.MonthStart
      ) AS [month],

      COUNT(
        DISTINCT o.Id
      ) AS orders,

      COALESCE(
        SUM(
          o.TotalCents
        ),
        0
      ) AS totalCents,

      COALESCE(
        (
          SELECT
            COUNT(*)

          FROM dbo.Tickets t

          WHERE
            t.IsDeleted = 0

            AND (
              @eventId IS NULL
              OR t.EventId =
                @eventId
            )

            AND t.IssuedAt >=
              m.MonthStart

            AND t.IssuedAt <
              DATEADD(
                MONTH,
                1,
                m.MonthStart
              )

            AND (
              @dateFrom IS NULL
              OR t.IssuedAt >=
                @dateFrom
            )

            AND (
              @dateToExclusive IS NULL
              OR t.IssuedAt <
                @dateToExclusive
            )
        ),
        0
      ) AS tickets

    FROM Months m

    LEFT JOIN dbo.Orders o
      ON o.PaidAt >=
        m.MonthStart

      AND o.PaidAt <
        DATEADD(
          MONTH,
          1,
          m.MonthStart
        )

      AND o.IsDeleted = 0

      AND (
        @eventId IS NULL
        OR o.EventId =
          @eventId
      )

      AND (
        @dateFrom IS NULL
        OR o.PaidAt >=
          @dateFrom
      )

      AND (
        @dateToExclusive IS NULL
        OR o.PaidAt <
          @dateToExclusive
      )

      AND EXISTS (
        SELECT
          1

        FROM dbo.OrderStatuses os

        WHERE
          os.Id =
            o.OrderStatusId

          AND os.Code =
            'paid'
      )

    GROUP BY
      m.MonthStart

    ORDER BY
      m.MonthStart ASC

    OPTION (
      MAXRECURSION 12
    );


    /* =====================================================
     * 4. SALES BY CHANNEL
     * =================================================== */

    SELECT
      COALESCE(
        NULLIF(
          LTRIM(
            RTRIM(
              o.SourceChannel
            )
          ),
          ''
        ),
        'unknown'
      ) AS channel,

      COUNT(*) AS orders,

      COALESCE(
        SUM(
          o.TotalCents
        ),
        0
      ) AS totalCents,

      COALESCE(
        (
          SELECT
            COUNT(*)

          FROM dbo.Tickets t

          WHERE
            t.OrderId =
              o.Id

            AND t.IsDeleted =
              0
        ),
        0
      ) AS tickets

    FROM dbo.Orders o

    INNER JOIN dbo.OrderStatuses os
      ON os.Id =
        o.OrderStatusId

    WHERE
      o.IsDeleted = 0

      AND os.Code =
        'paid'

      AND (
        @eventId IS NULL
        OR o.EventId =
          @eventId
      )

      AND (
        @dateFrom IS NULL
        OR o.PaidAt >=
          @dateFrom
      )

      AND (
        @dateToExclusive IS NULL
        OR o.PaidAt <
          @dateToExclusive
      )

    GROUP BY
      o.Id,
      o.SourceChannel,
      o.TotalCents

    ORDER BY
      tickets DESC,
      totalCents DESC;


    /* =====================================================
     * 5. SCAN SUMMARY
     * =================================================== */

    SELECT
      COUNT(*) AS totalScans,

      COALESCE(
        SUM(
          CASE
            WHEN ts.Result =
              'valid'
            THEN 1
            ELSE 0
          END
        ),
        0
      ) AS validScans,

      COALESCE(
        SUM(
          CASE
            WHEN ts.Result =
              'already_used'
            THEN 1
            ELSE 0
          END
        ),
        0
      ) AS alreadyUsedScans,

      COALESCE(
        SUM(
          CASE
            WHEN ts.Result =
              'revoked'
            THEN 1
            ELSE 0
          END
        ),
        0
      ) AS revokedScans,

      COALESCE(
        SUM(
          CASE
            WHEN ts.Result IN (
              'invalid',
              'error'
            )
            THEN 1
            ELSE 0
          END
        ),
        0
      ) AS errorScans

    FROM dbo.TicketScans ts

    WHERE
      (
        @eventId IS NULL
        OR ts.EventId =
          @eventId
      )

      AND (
        @dateFrom IS NULL
        OR ts.ScannedAt >=
          @dateFrom
      )

      AND (
        @dateToExclusive IS NULL
        OR ts.ScannedAt <
          @dateToExclusive
      );


    /* =====================================================
     * 6. SCAN HISTORY
     * =================================================== */

    SELECT TOP (500)
      ts.Id AS id,

      ts.TicketId AS ticketId,

      ts.EventId AS eventId,

      e.Name AS eventName,

      ts.QRCodeSnapshot
        AS ticketCode,

      ts.Result AS result,

      ts.ErrorCode
        AS errorCode,

      ts.ErrorMessage
        AS errorMessage,

      ts.GateName
        AS gateName,

      ts.ScannedAt
        AS scannedAt,

      ts.ScannerUserId
        AS scannerUserId,

      au.FullName
        AS scannerName,

      au.Email
        AS scannerEmail,

      t.Status
        AS ticketStatus,

      t.TierNameSnapshot
        AS tierName,

      l.Name
        AS localityName,

      t.SectionNameSnapshot
        AS sectionName,

      t.SeatLabel
        AS seatLabel,

      o.Code
        AS orderCode

    FROM dbo.TicketScans ts

    LEFT JOIN dbo.Tickets t
      ON t.Id =
        ts.TicketId

    LEFT JOIN dbo.Events e
      ON e.Id =
        ts.EventId

    LEFT JOIN dbo.AdminUsers au
      ON au.Id =
        ts.ScannerUserId

    LEFT JOIN dbo.Localities l
      ON l.Id =
        t.LocalityId

    LEFT JOIN dbo.Orders o
      ON o.Id =
        t.OrderId

    WHERE
      (
        @eventId IS NULL
        OR ts.EventId =
          @eventId
      )

      AND (
        @dateFrom IS NULL
        OR ts.ScannedAt >=
          @dateFrom
      )

      AND (
        @dateToExclusive IS NULL
        OR ts.ScannedAt <
          @dateToExclusive
      )

    ORDER BY
      ts.ScannedAt DESC,
      ts.CreatedAt DESC;


    /* =====================================================
     * 7. FINANCIAL SUMMARY
     *
     * IMPORTANT:
     *
     * We only report values that actually exist
     * in Orders.
     *
     * No fictional operating expenses,
     * advances or ISR are calculated here.
     * =================================================== */

    SELECT
      COUNT(*) AS paidOrders,

      COALESCE(
        SUM(
          o.SubtotalCents
        ),
        0
      ) AS subtotalCents,

      COALESCE(
        SUM(
          o.DiscountCents
        ),
        0
      ) AS discountCents,

      COALESCE(
        SUM(
          o.FeeCents
        ),
        0
      ) AS feeCents,

      COALESCE(
        SUM(
          o.TaxCents
        ),
        0
      ) AS taxCents,

      COALESCE(
        SUM(
          o.TotalCents
        ),
        0
      ) AS totalCents

    FROM dbo.Orders o

    INNER JOIN dbo.OrderStatuses os
      ON os.Id =
        o.OrderStatusId

    WHERE
      o.IsDeleted = 0

      AND os.Code =
        'paid'

      AND (
        @eventId IS NULL
        OR o.EventId =
          @eventId
      )

      AND (
        @dateFrom IS NULL
        OR o.PaidAt >=
          @dateFrom
      )

      AND (
        @dateToExclusive IS NULL
        OR o.PaidAt <
          @dateToExclusive
      );
  `);
}