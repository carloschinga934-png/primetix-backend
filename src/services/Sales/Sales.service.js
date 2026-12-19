import {
  LIST_ADMIN_SALES_EVENTS,
  LIST_ADMIN_SALES,
  GET_ADMIN_SALE_BY_ID,
  CANCEL_ADMIN_SALE,
} from '../../database/queries/salesQueries.js';

import { AppError }
  from '../../utils/AppError.js';

/**
 * Safely parses order metadata.
 */
function parseMetadata(metadataJson) {
  if (!metadataJson) {
    return {};
  }

  if (
    typeof metadataJson === 'object'
  ) {
    return metadataJson;
  }

  try {
    return JSON.parse(metadataJson);
  } catch {
    return {};
  }
}

/**
 * Returns the first non-empty string
 * found in metadata for the given keys.
 */
function pickMetadataValue(
  metadata,
  keys
) {
  for (const key of keys) {
    const value =
      metadata?.[key];

    if (
      typeof value === 'string' &&
      value.trim()
    ) {
      return value.trim();
    }
  }

  return null;
}

/**
 * Maps backend order status codes to the
 * status names expected by the BackOffice.
 */
function mapSaleStatus(statusCode) {
  switch (
    String(statusCode ?? '')
      .trim()
      .toLowerCase()
  ) {
    case 'paid':
      return 'completed';

    case 'cancelled':
    case 'canceled':
      return 'annulled';

    case 'refunded':
      return 'annulled';

    case 'pending':
    default:
      return 'pending';
  }
}

/**
 * Maps the stored source channel to the
 * values used by EventSales.tsx.
 */
function mapSalesChannel(
  sourceChannel
) {
  const value =
    String(sourceChannel ?? '')
      .trim()
      .toLowerCase();

  if (
    value === 'box_office' ||
    value === 'box-office' ||
    value === 'taquilla'
  ) {
    return 'box_office';
  }

  if (
    value === 'pos_authorized' ||
    value === 'pos-authorized' ||
    value === 'pos'
  ) {
    return 'pos_authorized';
  }

  return 'web_online';
}

/**
 * Maps different payment values to the
 * payment methods expected by the UI.
 */
function mapPaymentMethod(
  paymentMethod
) {
  const value =
    String(paymentMethod ?? '')
      .trim()
      .toLowerCase();

  if (
    value.includes('debit')
  ) {
    return 'debit_card';
  }

  if (
    value.includes('transfer')
  ) {
    return 'bank_transfer';
  }

  if (
    value === 'cash' ||
    value.includes('efectivo')
  ) {
    return 'cash';
  }

  return 'credit_card';
}

/**
 * Formats a stored timestamp without
 * forcing a client timezone conversion.
 */
function formatSaleDate(row) {
  return (
    row.paidAt ??
    row.confirmedAt ??
    row.placedAt ??
    row.createdAt ??
    null
  );
}

/**
 * GET /api/v1/admin/sales/events
 */
export async function listAdminSalesEvents() {
  const result =
    await LIST_ADMIN_SALES_EVENTS();

  return (
    result.recordset ?? []
  ).map((row) => ({
    id:
      row.id,

    name:
      row.name,

    slug:
      row.slug,

    startsAt:
      row.startsAt,

    endsAt:
      row.endsAt,

    currencyId:
      row.currencyId,

    currencyCode:
      row.currencyCode,

    currencySymbol:
      row.currencySymbol,

    paidOrders:
      Number(
        row.paidOrders
      ) || 0,

    totalSalesCents:
      Number(
        row.totalSalesCents
      ) || 0,
  }));
}

/**
 * GET /api/v1/admin/sales
 */
export async function listAdminSales(
  filters = {}
) {
  const result =
    await LIST_ADMIN_SALES(
      filters
    );

  return (
    result.recordset ?? []
  ).map((row) => {
    const metadata =
      parseMetadata(
        row.metadataJson
      );

    const customerName =
      pickMetadataValue(
        metadata,
        [
          'customerName',
          'customer_name',
          'buyerName',
          'buyer_name',
          'fullName',
          'full_name',
          'name',
        ]
      );

    const customerEmail =
      pickMetadataValue(
        metadata,
        [
          'customerEmail',
          'customer_email',
          'buyerEmail',
          'buyer_email',
          'email',
        ]
      );

    const customerPhone =
      pickMetadataValue(
        metadata,
        [
          'customerPhone',
          'customer_phone',
          'buyerPhone',
          'buyer_phone',
          'phone',
          'telephone',
        ]
      );

    return {
      id:
        row.id,

      saleCode:
        row.code,

      eventId:
        row.eventId,

      eventName:
        row.eventName,

      eventSlug:
        row.eventSlug,

      date:
        formatSaleDate(row),

      user: {
        name:
          customerName ??
          'Cliente sin nombre',

        email:
          customerEmail ??
          '',

        phone:
          customerPhone ??
          '',
      },

      salesChannel:
        mapSalesChannel(
          row.sourceChannel
        ),

      paymentMethod:
        mapPaymentMethod(
          row.paymentMethod
        ),

      status:
        mapSaleStatus(
          row.statusCode
        ),

      backendStatus: {
        id:
          Number(
            row.orderStatusId
          ) || 0,

        code:
          row.statusCode,

        name:
          row.statusName,
      },

      totalAmount:
        (
          Number(
            row.totalCents
          ) || 0
        ) / 100,

      subtotalAmount:
        (
          Number(
            row.subtotalCents
          ) || 0
        ) / 100,

      discountAmount:
        (
          Number(
            row.discountCents
          ) || 0
        ) / 100,

      feeAmount:
        (
          Number(
            row.feeCents
          ) || 0
        ) / 100,

      taxAmount:
        (
          Number(
            row.taxCents
          ) || 0
        ) / 100,

      ticketQuantity:
        Number(
          row.ticketQuantity
        ) || 0,

      currency: {
        id:
          row.currencyId,

        code:
          row.currencyCode,

        symbol:
          row.currencySymbol,
      },

      payment: {
        provider:
          row.paymentProvider,

        intentId:
          row.paymentIntentId,
      },

      metadata,
    };
  });
}

/**
 * GET /api/v1/admin/sales/:saleId
 */
export async function getAdminSaleById(
  saleId
) {
  const result =
    await GET_ADMIN_SALE_BY_ID(
      saleId
    );

  if (!result) {
    throw new AppError(
      'Sale not found',
      404,
      'SALE_NOT_FOUND'
    );
  }

  const row =
    result.order;

  const metadata =
    parseMetadata(
      row.metadataJson
    );

  const customerName =
    pickMetadataValue(
      metadata,
      [
        'customerName',
        'customer_name',
        'buyerName',
        'buyer_name',
        'fullName',
        'full_name',
        'name',
      ]
    );

  const customerEmail =
    pickMetadataValue(
      metadata,
      [
        'customerEmail',
        'customer_email',
        'buyerEmail',
        'buyer_email',
        'email',
      ]
    );

  const customerPhone =
    pickMetadataValue(
      metadata,
      [
        'customerPhone',
        'customer_phone',
        'buyerPhone',
        'buyer_phone',
        'phone',
        'telephone',
      ]
    );

  return {
    id:
      row.id,

    saleCode:
      row.code,

    eventId:
      row.eventId,

    eventName:
      row.eventName,

    eventSlug:
      row.eventSlug,

    date:
      formatSaleDate(row),

    user: {
      name:
        customerName ??
        'Cliente sin nombre',

      email:
        customerEmail ??
        '',

      phone:
        customerPhone ??
        '',
    },

    salesChannel:
      mapSalesChannel(
        row.sourceChannel
      ),

    paymentMethod:
      mapPaymentMethod(
        row.paymentMethod
      ),

    status:
      mapSaleStatus(
        row.statusCode
      ),

    backendStatus: {
      id:
        Number(
          row.orderStatusId
        ) || 0,

      code:
        row.statusCode,

      name:
        row.statusName,

      description:
        row.statusDescription,
    },

    totalAmount:
      (
        Number(
          row.totalCents
        ) || 0
      ) / 100,

    subtotalAmount:
      (
        Number(
          row.subtotalCents
        ) || 0
      ) / 100,

    discountAmount:
      (
        Number(
          row.discountCents
        ) || 0
      ) / 100,

    feeAmount:
      (
        Number(
          row.feeCents
        ) || 0
      ) / 100,

    taxAmount:
      (
        Number(
          row.taxCents
        ) || 0
      ) / 100,

    currency: {
      id:
        row.currencyId,

      code:
        row.currencyCode,

      symbol:
        row.currencySymbol,
    },

    payment: {
      provider:
        row.paymentProvider,

      intentId:
        row.paymentIntentId,
    },

    metadata,

    notes:
      row.notes,

    items:
      (
        result.items ?? []
      ).map((item) => ({
        id:
          item.id,

        sectionTypeId:
          item.sectionTypeId,

        sectionId:
          item.sectionId,

        name:
          item.tierName ??
          item.sectionName ??
          'Entrada',

        sectionName:
          item.sectionName,

        sectionColor:
          item.sectionColor,

        quantity:
          Number(
            item.quantity
          ) || 0,

        unitPrice:
          (
            Number(
              item.unitPriceCents
            ) || 0
          ) / 100,

        subtotal:
          (
            Number(
              item.subtotalCents
            ) || 0
          ) / 100,

        tierId:
          item.tierId,

        tierName:
          item.tierName,

        tierCode:
          item.tierCode,

        seatIdsJson:
          item.seatIdsJson,

        seatLabels:
          item.seatLabels,
      })),

    tickets:
      result.tickets ?? [],
  };
}
/**
 * PATCH /api/v1/admin/sales/:saleId/cancel
 *
 * Cancels an order and revokes its
 * non-used tickets.
 */
export async function cancelAdminSale(
  saleId
) {
  const result =
    await CANCEL_ADMIN_SALE(
      saleId
    );

  if (
    result.status ===
    'not_found'
  ) {
    throw new AppError(
      'Sale not found',
      404
    );
  }

  if (
    result.status ===
    'already_cancelled'
  ) {
    throw new AppError(
      'Sale has already been cancelled',
      409
    );
  }

  if (
    result.status ===
    'already_refunded'
  ) {
    throw new AppError(
      'A refunded sale cannot be cancelled',
      409
    );
  }

  if (
    result.status ===
    'used_tickets'
  ) {
    throw new AppError(
      `Sale cannot be cancelled because ${result.usedTickets} ticket(s) have already been used`,
      409
    );
  }

  return {
    id:
      result.saleId,

    saleCode:
      result.saleCode,

    previousStatus:
      result.previousStatus,

    status:
      result.newStatus,

    revokedTickets:
      Number(
        result.revokedTickets
      ) || 0,
  };
}