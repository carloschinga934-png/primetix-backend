import sql from 'mssql';

import { connectDB } from '../../config/db.js';

/**
 * Returns the complete administrative dashboard metrics.
 *
 * Optional filters:
 * - eventId
 * - dateFrom
 * - dateTo
 *
 * Result sets:
 * 0 -> Event metrics
 * 1 -> Sales / order metrics
 * 2 -> Ticket metrics
 * 3 -> Recent paid sales
 * 4 -> Monthly paid sales (last 12 months)
 * 5 -> Sales by event
 * 6 -> Occupancy / attendance by event
 */
export async function GET_ADMIN_DASHBOARD_METRICS({
  eventId = null,
  dateFrom = null,
  dateTo = null,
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
    'dateFrom',
    sql.DateTime2,
    dateFrom
      ? new Date(dateFrom)
      : null
  );

  request.input(
    'dateTo',
    sql.DateTime2,
    dateTo
      ? new Date(dateTo)
      : null
  );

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
            date,
            @dateTo
          )
        )
      END;


    /* =====================================================
     * 1. EVENT METRICS
     * =================================================== */

    SELECT
      COUNT(*) AS totalEvents,

      SUM(
        CASE
          WHEN es.Code NOT IN (
            'cancelled',
            'finished'
          )
          THEN 1
          ELSE 0
        END
      ) AS activeEvents,

      SUM(
        CASE
          WHEN es.Code = 'draft'
          THEN 1
          ELSE 0
        END
      ) AS draftEvents,

      SUM(
        CASE
          WHEN es.Code = 'on_sale'
          THEN 1
          ELSE 0
        END
      ) AS onSaleEvents,

      SUM(
        CASE
          WHEN es.Code = 'sold_out'
          THEN 1
          ELSE 0
        END
      ) AS soldOutEvents,

      SUM(
        CASE
          WHEN es.Code = 'postponed'
          THEN 1
          ELSE 0
        END
      ) AS postponedEvents,

      SUM(
        CASE
          WHEN es.Code = 'cancelled'
          THEN 1
          ELSE 0
        END
      ) AS cancelledEvents,

      SUM(
        CASE
          WHEN es.Code = 'finished'
          THEN 1
          ELSE 0
        END
      ) AS finishedEvents

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id =
        e.EventStatusId

    WHERE
      e.IsDeleted = 0

      AND (
        @eventId IS NULL
        OR e.Id =
          @eventId
      );


    /* =====================================================
     * 2. PAID ORDER / SALES METRICS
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


    /* =====================================================
     * 3. TICKET METRICS
     * =================================================== */

    SELECT
      COUNT(*) AS totalTickets,

      COALESCE(
        SUM(
          CASE
            WHEN
              t.UsedAt IS NOT NULL
              AND t.RevokedAt IS NULL
            THEN 1
            ELSE 0
          END
        ),
        0
      ) AS usedTickets,

      COALESCE(
        SUM(
          CASE
            WHEN
              t.UsedAt IS NULL
              AND t.RevokedAt IS NULL
            THEN 1
            ELSE 0
          END
        ),
        0
      ) AS availableTickets,

      COALESCE(
        SUM(
          CASE
            WHEN
              t.RevokedAt IS NOT NULL
            THEN 1
            ELSE 0
          END
        ),
        0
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
      );


    /* =====================================================
     * 4. RECENT PAID SALES
     * =================================================== */

    SELECT TOP (10)
      o.Id AS id,
      o.Code AS code,

      o.EventId AS eventId,
      e.Name AS eventName,

      o.TotalCents AS totalCents,

      o.CurrencyId AS currencyId,
      c.Code AS currencyCode,
      c.Symbol AS currencySymbol,

      o.PaidAt AS paidAt,
      o.CreatedAt AS createdAt

    FROM dbo.Orders o

    INNER JOIN dbo.OrderStatuses os
      ON os.Id =
        o.OrderStatusId

    INNER JOIN dbo.Events e
      ON e.Id =
        o.EventId

    INNER JOIN dbo.Currencies c
      ON c.Id =
        o.CurrencyId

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

    ORDER BY
      o.PaidAt DESC,
      o.CreatedAt DESC;


    /* =====================================================
     * 5. MONTHLY PAID SALES - LAST 12 MONTHS
     * =================================================== */

    ;WITH Months AS (
      SELECT
        DATEFROMPARTS(
          YEAR(GETDATE()),
          MONTH(GETDATE()),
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
              YEAR(GETDATE()),
              MONTH(GETDATE()),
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
        o.Id
      ) AS orders,

      COALESCE(
        SUM(
          o.TotalCents
        ),
        0
      ) AS totalCents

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
     * 6. SALES BY EVENT
     * =================================================== */

    ;WITH PaidOrdersByEvent AS (
      SELECT
        o.EventId,

        COUNT(*) AS paidOrders,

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
        )

      GROUP BY
        o.EventId
    ),

    TicketsByEvent AS (
      SELECT
        t.EventId,

        COUNT(*) AS tickets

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

      GROUP BY
        t.EventId
    )

    SELECT TOP (10)
      e.Id AS eventId,
      e.Name AS eventName,

      COALESCE(
        po.paidOrders,
        0
      ) AS paidOrders,

      COALESCE(
        tb.tickets,
        0
      ) AS tickets,

      COALESCE(
        po.totalCents,
        0
      ) AS totalCents,

      c.Id AS currencyId,
      c.Code AS currencyCode,
      c.Symbol AS currencySymbol

    FROM dbo.Events e

    LEFT JOIN PaidOrdersByEvent po
      ON po.EventId =
        e.Id

    LEFT JOIN TicketsByEvent tb
      ON tb.EventId =
        e.Id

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
      totalCents DESC,
      paidOrders DESC,
      e.Name ASC;


    /* =====================================================
     * 7. OCCUPANCY / ATTENDANCE BY EVENT
     * =================================================== */

    ;WITH TicketStatsByEvent AS (
      SELECT
        t.EventId,

        COUNT(*) AS issuedTickets,

        SUM(
          CASE
            WHEN
              t.UsedAt IS NOT NULL
              AND t.RevokedAt IS NULL
            THEN 1
            ELSE 0
          END
        ) AS usedTickets,

        SUM(
          CASE
            WHEN
              t.UsedAt IS NULL
              AND t.RevokedAt IS NULL
            THEN 1
            ELSE 0
          END
        ) AS availableTickets,

        SUM(
          CASE
            WHEN
              t.RevokedAt IS NOT NULL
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

      GROUP BY
        t.EventId
    )

    SELECT TOP (10)
      e.Id AS eventId,
      e.Name AS eventName,

      e.EventStatusId AS eventStatusId,

      es.Code AS statusCode,
      es.Name AS statusName,

      COALESCE(
        e.CapacityOverride,
        e.TotalCapacity,
        0
      ) AS capacity,

      COALESCE(
        ts.issuedTickets,
        0
      ) AS issuedTickets,

      COALESCE(
        ts.usedTickets,
        0
      ) AS usedTickets,

      COALESCE(
        ts.availableTickets,
        0
      ) AS availableTickets,

      COALESCE(
        ts.revokedTickets,
        0
      ) AS revokedTickets,

      CASE
        WHEN COALESCE(
          e.CapacityOverride,
          e.TotalCapacity,
          0
        ) > 0

        THEN CAST(
          (
            CAST(
              COALESCE(
                ts.issuedTickets,
                0
              )
              AS DECIMAL(18, 4)
            )
            /
            CAST(
              COALESCE(
                e.CapacityOverride,
                e.TotalCapacity
              )
              AS DECIMAL(18, 4)
            )
          ) * 100

          AS DECIMAL(10, 2)
        )

        ELSE 0
      END AS occupancyPercent,

      CASE
        WHEN COALESCE(
          e.CapacityOverride,
          e.TotalCapacity,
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
              COALESCE(
                e.CapacityOverride,
                e.TotalCapacity
              )
              AS DECIMAL(18, 4)
            )
          ) * 100

          AS DECIMAL(10, 2)
        )

        ELSE 0
      END AS attendancePercent

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id =
        e.EventStatusId

    LEFT JOIN TicketStatsByEvent ts
      ON ts.EventId =
        e.Id

    WHERE
      e.IsDeleted = 0

      AND (
        @eventId IS NULL
        OR e.Id =
          @eventId
      )

    ORDER BY
      occupancyPercent DESC,
      issuedTickets DESC,
      e.Name ASC;
  `);
}