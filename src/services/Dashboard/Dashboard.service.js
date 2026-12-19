import {
  GET_ADMIN_DASHBOARD_METRICS,
} from '../../database/queries/dashboardQueries.js';

/**
 * Returns formatted administrative
 * dashboard metrics.
 */
export async function getAdminDashboardMetrics(
  filters = {}
) {
  const result =
    await GET_ADMIN_DASHBOARD_METRICS(
      filters
    );

  const eventRow =
    result.recordsets?.[0]?.[0] ??
    {};

  const salesRow =
    result.recordsets?.[1]?.[0] ??
    {};

  const ticketRow =
    result.recordsets?.[2]?.[0] ??
    {};

  const recentSales =
    result.recordsets?.[3] ??
    [];

  const monthlySales =
    result.recordsets?.[4] ??
    [];

  const salesByEvent =
    result.recordsets?.[5] ??
    [];

  const occupancyByEvent =
    result.recordsets?.[6] ??
    [];

  return {
    events: {
      total:
        Number(
          eventRow.totalEvents
        ) || 0,

      active:
        Number(
          eventRow.activeEvents
        ) || 0,

      draft:
        Number(
          eventRow.draftEvents
        ) || 0,

      onSale:
        Number(
          eventRow.onSaleEvents
        ) || 0,

      soldOut:
        Number(
          eventRow.soldOutEvents
        ) || 0,

      postponed:
        Number(
          eventRow.postponedEvents
        ) || 0,

      cancelled:
        Number(
          eventRow.cancelledEvents
        ) || 0,

      finished:
        Number(
          eventRow.finishedEvents
        ) || 0,
    },

    orders: {
      paid:
        Number(
          salesRow.paidOrders
        ) || 0,
    },

    sales: {
      subtotalCents:
        Number(
          salesRow.subtotalCents
        ) || 0,

      discountCents:
        Number(
          salesRow.discountCents
        ) || 0,

      feeCents:
        Number(
          salesRow.feeCents
        ) || 0,

      taxCents:
        Number(
          salesRow.taxCents
        ) || 0,

      totalCents:
        Number(
          salesRow.totalCents
        ) || 0,
    },

    tickets: {
      total:
        Number(
          ticketRow.totalTickets
        ) || 0,

      used:
        Number(
          ticketRow.usedTickets
        ) || 0,

      available:
        Number(
          ticketRow.availableTickets
        ) || 0,

      revoked:
        Number(
          ticketRow.revokedTickets
        ) || 0,
    },

    recentSales:
      recentSales.map(
        (sale) => ({
          id:
            sale.id,

          code:
            sale.code,

          eventId:
            sale.eventId,

          eventName:
            sale.eventName,

          totalCents:
            Number(
              sale.totalCents
            ) || 0,

          currencyId:
            sale.currencyId,

          currencyCode:
            sale.currencyCode,

          currencySymbol:
            sale.currencySymbol,

          paidAt:
            sale.paidAt,

          createdAt:
            sale.createdAt,
        })
      ),

    monthlySales:
      monthlySales.map(
        (item) => ({
          year:
            Number(
              item.year
            ) || 0,

          month:
            Number(
              item.month
            ) || 0,

          orders:
            Number(
              item.orders
            ) || 0,

          totalCents:
            Number(
              item.totalCents
            ) || 0,
        })
      ),

    salesByEvent:
      salesByEvent.map(
        (item) => ({
          eventId:
            item.eventId,

          eventName:
            item.eventName,

          paidOrders:
            Number(
              item.paidOrders
            ) || 0,

          tickets:
            Number(
              item.tickets
            ) || 0,

          totalCents:
            Number(
              item.totalCents
            ) || 0,

          currencyId:
            item.currencyId,

          currencyCode:
            item.currencyCode,

          currencySymbol:
            item.currencySymbol,
        })
      ),

    occupancyByEvent:
      occupancyByEvent.map(
        (item) => ({
          eventId:
            item.eventId,

          eventName:
            item.eventName,

          eventStatusId:
            Number(
              item.eventStatusId
            ) || 0,

          statusCode:
            item.statusCode,

          statusName:
            item.statusName,

          capacity:
            Number(
              item.capacity
            ) || 0,

          issuedTickets:
            Number(
              item.issuedTickets
            ) || 0,

          usedTickets:
            Number(
              item.usedTickets
            ) || 0,

          availableTickets:
            Number(
              item.availableTickets
            ) || 0,

          revokedTickets:
            Number(
              item.revokedTickets
            ) || 0,

          occupancyPercent:
            Number(
              item.occupancyPercent
            ) || 0,

          attendancePercent:
            Number(
              item.attendancePercent
            ) || 0,
        })
      ),
  };
}