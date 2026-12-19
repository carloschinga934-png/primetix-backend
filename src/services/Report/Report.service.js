import {
  GET_ADMIN_REPORTS,
} from '../../database/queries/reportQueries.js';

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

/* =========================================================
 * REPORT SERVICE
 * ======================================================= */

/**
 * Returns formatted administrative reports.
 *
 * Filters:
 * - eventId
 * - dateFrom
 * - dateTo
 */
export async function getAdminReports(
  filters = {}
) {
  const result =
    await GET_ADMIN_REPORTS(
      filters
    );

  /* =======================================================
   * RECORDSETS
   * ===================================================== */

  const eventsRows =
    result.recordsets?.[0] ??
    [];

  const summaryRow =
    result.recordsets?.[1]?.[0] ??
    {};

  const monthlyRows =
    result.recordsets?.[2] ??
    [];

  const channelRows =
    result.recordsets?.[3] ??
    [];

  const scanSummaryRow =
    result.recordsets?.[4]?.[0] ??
    {};

  const scanRows =
    result.recordsets?.[5] ??
    [];

  const financialRow =
    result.recordsets?.[6]?.[0] ??
    {};

  /* =======================================================
   * EVENTS
   * ===================================================== */

  const events =
    eventsRows.map(
      (
        item
      ) => ({
        id:
          item.id,

        name:
          item.name,

        slug:
          item.slug,

        startsAt:
          item.startsAt,

        endsAt:
          item.endsAt,

        capacity:
          toNumber(
            item.capacity
          ),

        currencyId:
          item.currencyId,

        currencyCode:
          item.currencyCode,

        currencySymbol:
          item.currencySymbol,

        eventStatusId:
          toNumber(
            item.eventStatusId
          ),

        statusCode:
          item.statusCode,

        statusName:
          item.statusName,
      })
    );

  /* =======================================================
   * SUMMARY
   * ===================================================== */

  const summary = {
    orders: {
      paid:
        toNumber(
          summaryRow.paidOrders
        ),
    },

    sales: {
      subtotalCents:
        toNumber(
          summaryRow.subtotalCents
        ),

      discountCents:
        toNumber(
          summaryRow.discountCents
        ),

      feeCents:
        toNumber(
          summaryRow.feeCents
        ),

      taxCents:
        toNumber(
          summaryRow.taxCents
        ),

      totalCents:
        toNumber(
          summaryRow.totalCents
        ),
    },

    tickets: {
      total:
        toNumber(
          summaryRow.totalTickets
        ),

      issued:
        toNumber(
          summaryRow.issuedTickets
        ),

      used:
        toNumber(
          summaryRow.usedTickets
        ),

      revoked:
        toNumber(
          summaryRow.revokedTickets
        ),
    },

    scans: {
      total:
        toNumber(
          summaryRow.totalScans
        ),

      valid:
        toNumber(
          summaryRow.validScans
        ),

      alreadyUsed:
        toNumber(
          summaryRow.alreadyUsedScans
        ),

      revoked:
        toNumber(
          summaryRow.revokedScans
        ),

      errors:
        toNumber(
          summaryRow.errorScans
        ),
    },

    attendance: {
      capacity:
        toNumber(
          summaryRow.capacity
        ),

      percent:
        toNumber(
          summaryRow.attendancePercent
        ),
    },
  };

  /* =======================================================
   * MONTHLY SALES
   * ===================================================== */

  const monthlySales =
    monthlyRows.map(
      (
        item
      ) => ({
        year:
          toNumber(
            item.year
          ),

        month:
          toNumber(
            item.month
          ),

        orders:
          toNumber(
            item.orders
          ),

        tickets:
          toNumber(
            item.tickets
          ),

        totalCents:
          toNumber(
            item.totalCents
          ),
      })
    );

  /* =======================================================
   * SALES CHANNELS
   * ===================================================== */

  /*
   * reportQueries devuelve una fila por orden
   * para poder contar tickets por OrderId.
   *
   * Aquí agrupamos por canal.
   */
  const channelMap =
    new Map();

  for (
    const item of channelRows
  ) {
    const channel =
      String(
        item.channel ??
          'unknown'
      )
        .trim()
        .toLowerCase() ||
      'unknown';

    const current =
      channelMap.get(
        channel
      ) ?? {
        channel,

        orders:
          0,

        tickets:
          0,

        totalCents:
          0,
      };

    current.orders +=
      toNumber(
        item.orders
      );

    current.tickets +=
      toNumber(
        item.tickets
      );

    current.totalCents +=
      toNumber(
        item.totalCents
      );

    channelMap.set(
      channel,
      current
    );
  }

  const salesChannels =
    Array.from(
      channelMap.values()
    ).sort(
      (
        a,
        b
      ) => {
        if (
          b.tickets !==
          a.tickets
        ) {
          return (
            b.tickets -
            a.tickets
          );
        }

        return (
          b.totalCents -
          a.totalCents
        );
      }
    );

  /* =======================================================
   * SCAN SUMMARY
   * ===================================================== */

  const scanSummary = {
    total:
      toNumber(
        scanSummaryRow.totalScans
      ),

    valid:
      toNumber(
        scanSummaryRow.validScans
      ),

    alreadyUsed:
      toNumber(
        scanSummaryRow.alreadyUsedScans
      ),

    revoked:
      toNumber(
        scanSummaryRow.revokedScans
      ),

    errors:
      toNumber(
        scanSummaryRow.errorScans
      ),
  };

  /* =======================================================
   * SCAN HISTORY
   * ===================================================== */

  const scans =
    scanRows.map(
      (
        item
      ) => ({
        id:
          item.id,

        ticketId:
          item.ticketId,

        eventId:
          item.eventId,

        eventName:
          item.eventName,

        ticketCode:
          item.ticketCode,

        result:
          item.result,

        errorCode:
          item.errorCode,

        errorMessage:
          item.errorMessage,

        gateName:
          item.gateName,

        scannedAt:
          item.scannedAt,

        scannerUserId:
          item.scannerUserId,

        scannerName:
          item.scannerName,

        scannerEmail:
          item.scannerEmail,

        ticketStatus:
          item.ticketStatus,

        tierName:
          item.tierName,

        localityName:
          item.localityName,

        sectionName:
          item.sectionName,

        seatLabel:
          item.seatLabel,

        orderCode:
          item.orderCode,
      })
    );

  /* =======================================================
   * FINANCIALS
   * ===================================================== */

  const financials = {
    paidOrders:
      toNumber(
        financialRow.paidOrders
      ),

    subtotalCents:
      toNumber(
        financialRow.subtotalCents
      ),

    discountCents:
      toNumber(
        financialRow.discountCents
      ),

    feeCents:
      toNumber(
        financialRow.feeCents
      ),

    taxCents:
      toNumber(
        financialRow.taxCents
      ),

    totalCents:
      toNumber(
        financialRow.totalCents
      ),
  };

  /* =======================================================
   * RESPONSE
   * ===================================================== */

  return {
    events,

    summary,

    monthlySales,

    salesChannels,

    scanSummary,

    scans,

    financials,
  };
}