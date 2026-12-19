import { randomUUID } from 'crypto';

import {
  GET_EVENT_BY_SLUG,
  GET_TIER_LOCALITY_BY_TIER_CODE,
  GET_TIER_SERVICE_FEE_BY_ID,
  INSERT_ORDER_WITH_ITEMS,
  CONFIRM_ORDER_PAID,
  CANCEL_PENDING_ORDER,
  GET_ORDER_STATUS,
  GET_CHECKOUT_ORDER_BY_ID,
  ATTACH_CUSTOMER_TO_PENDING_ORDER,
} from '../../database/queries/checkoutQueries.js';

import {
  GET_PUBLIC_LOCALITY_PRICE,
} from '../../database/queries/discountQueries.js';

import {
  emitInventoryUpdated,
} from '../../socket/socket.js';

import {
  resolveCheckoutCustomer,
} from '../Customer/Customer.service.js';

/**
 * Creates an application error.
 */
function createHttpError(
  message,
  status,
  code,
  details = null
) {
  const error =
    new Error(message);

  error.status =
    status;

  error.code =
    code;

  if (details) {
    error.details =
      details;
  }

  return error;
}

const DEFAULT_EXPIRATION_MINUTES =
  10;

/**
 * POST /api/public/checkout/orders
 *
 * Creates a pending order with server-side
 * pricing.
 *
 * Nothing is charged here.
 *
 * Customer is OPTIONAL at this stage.
 *
 * This allows the flow:
 *
 * ticket selection
 * -> pending order
 * -> checkout page
 * -> customer/contact data
 * -> payment
 *
 * IMPORTANT:
 *
 * Both ticket price and service fee
 * are resolved from the backend/database.
 *
 * The browser is NOT authoritative for:
 *
 * - ticket price
 * - service fee
 * - total
 */
export async function createOrder(
  body
) {
  // =========================================================
  // Event
  // =========================================================

  const eventResult =
    await GET_EVENT_BY_SLUG(
      body.eventSlug
    );

  if (
    !eventResult
      .recordset
      .length
  ) {
    throw createHttpError(
      'Event not found',
      404,
      'EVENT_NOT_FOUND'
    );
  }

  const event =
    eventResult
      .recordset[0];

  // =========================================================
  // Customer
  // =========================================================
  //
  // Customer is now OPTIONAL during order creation.
  //
  // Existing clients that still send customer continue
  // to work.
  //
  // New checkout flow:
  //
  // PurchaseCard
  // -> creates pending order without customer
  // -> checkout page collects customer data
  // -> customer is attached later.
  //

  let customer =
    null;

  if (
    body.customer &&
    typeof body.customer ===
      'object'
  ) {
    customer =
      await resolveCheckoutCustomer({
        email:
          body.customer.email,

        fullName:
          body.customer.fullName ??
          null,

        phone:
          body.customer.phone,

        countryCode:
          body.customer.countryCode ??
          null,

        locale:
          body.customer.locale ??
          null,

        auth0Subject:
          body.customer.auth0Subject ??
          null,

        acceptsMarketing:
          body.customer.acceptsMarketing ??
          false,
      });

    if (
      !customer ||
      !customer.customerId
    ) {
      throw createHttpError(
        'Could not resolve checkout customer',
        500,
        'CUSTOMER_RESOLUTION_FAILED'
      );
    }
  }

  // =========================================================
  // Order items
  // =========================================================

  const resolvedItems = [];

  /**
   * Price totals are always stored
   * in cents.
   */
  let subtotalCents =
    0;

  /**
   * Service fee is calculated
   * from the Tier configuration.
   *
   * We NEVER trust body.feeCents.
   */
  let feeCents =
    0;

  for (
    const item
    of body.items
  ) {
    let priceResult;

    // ========================================================
    // Resolve authoritative ticket price
    // ========================================================

    if (
      item.sectionId
    ) {
      priceResult =
        await GET_PUBLIC_LOCALITY_PRICE(
          {
            eventId:
              event.eventId,

            localityId:
              item.sectionId,
          }
        );
    } else if (
      item.tierCode
    ) {
      priceResult =
        await GET_TIER_LOCALITY_BY_TIER_CODE(
          {
            eventSlug:
              body.eventSlug,

            tierCode:
              item.tierCode,
          }
        );
    }

    if (
      !priceResult ||
      !priceResult
        .recordset
        .length
    ) {
      throw createHttpError(
        'Locality is not available for this event',
        400,
        'INVALID_LOCALITY',
        {
          sectionId:
            item.sectionId,

          tierCode:
            item.tierCode,
        }
      );
    }

    const priceRow =
      priceResult
        .recordset[0];

    // ========================================================
    // Quantity
    // ========================================================

    const quantity =
      Number(
        item.quantity
      );

    if (
      !Number.isInteger(
        quantity
      ) ||
      quantity < 1
    ) {
      throw createHttpError(
        'Quantity must be at least one',
        400,
        'INVALID_QUANTITY'
      );
    }

    // ========================================================
    // Ticket price
    // ========================================================

    const effectivePriceCents =
      Number(
        priceRow
          .effectivePriceCents
      );

    if (
      !Number.isFinite(
        effectivePriceCents
      ) ||
      effectivePriceCents < 0
    ) {
      throw createHttpError(
        'Invalid ticket price',
        500,
        'INVALID_TICKET_PRICE'
      );
    }

    // ========================================================
    // Max per order
    // ========================================================

    const maxPerOrder =
      priceRow
        .maxPerOrder ==
      null
        ? null
        : Number(
            priceRow
              .maxPerOrder
          );

    if (
      maxPerOrder != null &&
      quantity >
        maxPerOrder
    ) {
      throw createHttpError(
        'Quantity exceeds the maximum allowed per order',
        400,
        'MAX_PER_ORDER_EXCEEDED',
        {
          sectionId:
            item.sectionId,

          tierCode:
            item.tierCode,

          maxPerOrder,
        }
      );
    }

    // ========================================================
    // Ticket subtotal
    // ========================================================

    const lineSubtotalCents =
      effectivePriceCents *
      quantity;

    subtotalCents +=
      lineSubtotalCents;

    // ========================================================
    // Authoritative service fee
    // ========================================================

    const tierId =
      priceRow
        .tierId ??
      null;

    let lineFeeCents =
      0;

    if (tierId) {
      const feeResult =
        await GET_TIER_SERVICE_FEE_BY_ID(
          {
            eventId:
              event.eventId,

            tierId,
          }
        );

      if (
        feeResult &&
        feeResult
          .recordset
          .length
      ) {
        const feeRow =
          feeResult
            .recordset[0];

        const serviceFeeType =
          feeRow
            .serviceFeeType ??
          'fixed';

        const serviceFeeValue =
          Number(
            feeRow
              .serviceFeeValue ??
              0
          );

        if (
          Number.isFinite(
            serviceFeeValue
          ) &&
          serviceFeeValue >
            0
        ) {
          if (
            serviceFeeType ===
            'percentage'
          ) {
            const feePerUnitCents =
              Math.round(
                (
                  effectivePriceCents *
                  serviceFeeValue
                ) /
                  100
              );

            lineFeeCents =
              feePerUnitCents *
              quantity;
          } else {
            const feePerUnitCents =
              Math.max(
                0,
                Math.round(
                  serviceFeeValue
                )
              );

            lineFeeCents =
              feePerUnitCents *
              quantity;
          }
        }
      }
    }

    feeCents +=
      lineFeeCents;

    // ========================================================
    // Seat handling
    // ========================================================

    const isSeated =
      Number(
        priceRow
          .sectionTypeId
      ) === 2;

    let seatIds =
      Array.isArray(
        item.seatIds
      )
        ? item.seatIds.map(
            (seatId) =>
              String(seatId)
          )
        : [];

    if (isSeated) {
      if (
        seatIds.length !==
        quantity
      ) {
        throw createHttpError(
          'Every seated ticket requires a selected seat',
          400,
          'SEATS_REQUIRED'
        );
      }

      if (
        seatIds.some(
          (seatId) =>
            !isUuid(seatId)
        )
      ) {
        throw createHttpError(
          'One or more seat identifiers are invalid',
          400,
          'INVALID_SEAT_ID'
        );
      }

      const uniqueSeatIds =
        new Set(
          seatIds.map(
            (seatId) =>
              seatId.toLowerCase()
          )
        );

      if (
        uniqueSeatIds.size !==
        seatIds.length
      ) {
        throw createHttpError(
          'The same seat cannot be selected more than once',
          409,
          'DUPLICATE_SEAT_SELECTION'
        );
      }
    } else {
      seatIds = [];
    }

    const seatLabels =
      Array.isArray(
        item.seatLabels
      )
        ? item.seatLabels.slice(
            0,
            quantity
          )
        : [];

    // ========================================================
    // Resolved order item
    // ========================================================

    resolvedItems.push(
      {
        itemId:
          randomUUID(),

        sectionTypeId:
          priceRow
            .sectionTypeId,

        sectionId:
          String(
            priceRow
              .localityId
          ),

        sectionNameSnapshot:
          priceRow
            .localityName,

        sectionColorSnapshot:
          priceRow
            .localityColor ??
          null,

        quantity,

        seatIdsJson:
          seatIds.length >
          0
            ? JSON.stringify(
                seatIds
              )
            : null,

        seatLabels:
          seatLabels.length >
          0
            ? JSON.stringify(
                seatLabels
              )
            : null,

        unitPriceCents:
          effectivePriceCents,

        subtotalCents:
          lineSubtotalCents,

        tierId,

        tierNameSnapshot:
          priceRow
            .tierName ??
          null,

        tierCodeSnapshot:
          priceRow
            .tierCode ??
          null,

        serviceFeeCents:
          lineFeeCents,
      }
    );
  }

  // =========================================================
  // Defensive subtotal validation
  // =========================================================

  if (
    subtotalCents <= 0
  ) {
    throw createHttpError(
      'Cart subtotal must be greater than zero',
      400,
      'INVALID_CART_SUBTOTAL'
    );
  }

  // =========================================================
  // Final pricing
  // =========================================================

  const discountCents =
    0;

  const taxCents =
    0;

  const totalCents =
    subtotalCents +
    feeCents;

  // =========================================================
  // Order
  // =========================================================

  const orderId =
    randomUUID();

  const metadata = {
    source:
      'primetix-web',
  };

  if (
    body.metadata &&
    typeof body.metadata ===
      'object'
  ) {
    for (
      const [
        key,
        value,
      ]
      of Object.entries(
        body.metadata
      )
    ) {
      if (
        typeof value ===
        'string'
      ) {
        metadata[key] =
          value;
      }
    }
  }

  // =========================================================
  // Persist order + items
  // =========================================================

  const inserted =
    await INSERT_ORDER_WITH_ITEMS(
      {
        orderId,

        code:
          orderCode(
            orderId,
            event.eventSlug
          ),

        eventId:
          event.eventId,

        /**
         * Customer can be NULL while the
         * pending checkout is being completed.
         */
        customerId:
          customer?.customerId ??
          null,

        orderStatusId:
          1,

        currencyId:
          event.currencyId,

        subtotalCents,

        discountCents,

        feeCents,

        taxCents,

        totalCents,

        sourceChannel:
          body
            .sourceChannel ??
          'primetix-web',

        metadataJson:
          JSON.stringify(
            metadata
          ),

        expiresAt:
          expirationDate(),

        items:
          resolvedItems,
      }
    );

  // =========================================================
  // Inventory notification
  // =========================================================

  emitInventoryUpdated({
    eventSlug:
      event.eventSlug,

    reason:
      'order_pending_created',

    orderId:
      inserted.orderId,
  });

  // =========================================================
  // Response
  // =========================================================

  return {
    orderId:
      inserted.orderId,

    code:
      inserted.code,

    status:
      'pending',

    eventSlug:
      event.eventSlug,

    eventName:
      event.eventName,

    currencyId:
      event.currencyId,

    placedAt:
      inserted.placedAt,

    /**
     * Customer is NULL in the new guest
     * reservation flow.
     *
     * Existing clients that still send
     * customer continue receiving it.
     */
    customer:
      customer
        ? {
            customerId:
              customer.customerId,

            email:
              customer.email,

            fullName:
              customer.fullName,

            phone:
              customer.phone,
          }
        : null,

    pricing: {
      subtotalCents,

      discountCents,

      feeCents,

      taxCents,

      totalCents,
    },

    items:
      resolvedItems.map(
        (item) => ({
          orderItemId:
            item.itemId,

          name:
            item
              .sectionNameSnapshot,

          quantity:
            item.quantity,

          unitPriceCents:
            item
              .unitPriceCents,

          subtotalCents:
            item
              .subtotalCents,

          serviceFeeCents:
            item
              .serviceFeeCents,
        })
      ),
  };
}
/**
 * POST /api/public/checkout/orders/:orderId/customer
 *
 * Resolves/creates the customer and associates it
 * with an existing pending checkout order.
 *
 * The order must:
 *
 * - exist
 * - still be pending
 * - not be expired
 *
 * Customer data is collected in the checkout page,
 * not in the event PurchaseCard.
 */
export async function attachCustomerToOrder(
  orderId,
  body
) {
  if (
    !body ||
    typeof body !==
      'object'
  ) {
    throw createHttpError(
      'Customer information is required',
      400,
      'CUSTOMER_REQUIRED'
    );
  }

  const customer =
    await resolveCheckoutCustomer({
      email:
        body.email,

      fullName:
        body.fullName ??
        null,

      phone:
        body.phone,

      countryCode:
        body.countryCode ??
        null,

      locale:
        body.locale ??
        null,

      auth0Subject:
        body.auth0Subject ??
        null,

      acceptsMarketing:
        body.acceptsMarketing ??
        false,
    });

  if (
    !customer ||
    !customer.customerId
  ) {
    throw createHttpError(
      'Could not resolve checkout customer',
      500,
      'CUSTOMER_RESOLUTION_FAILED'
    );
  }

  const attached =
    await ATTACH_CUSTOMER_TO_PENDING_ORDER({
      orderId,

      customerId:
        customer.customerId,
    });

  return {
    orderId:
      attached.orderId,

    status:
      attached.status,

    eventId:
      attached.eventId,

    eventSlug:
      attached.eventSlug,

    alreadyAttached:
      attached.alreadyAttached,

    customer: {
      customerId:
        customer.customerId,

      email:
        customer.email,

      fullName:
        customer.fullName,

      phone:
        customer.phone,
    },
  };
}

/**
 * POST /api/public/checkout/orders/:orderId/cancel
 */
export async function cancelOrder(
  orderId
) {
  const result =
    await CANCEL_PENDING_ORDER(
      orderId
    );

  if (
    !result.alreadyCancelled
  ) {
    emitInventoryUpdated({
      eventSlug:
        result.eventSlug,

      reason:
        'order_cancelled',

      orderId:
        result.orderId,
    });
  }

  return result;
}

/**
 * POST /api/public/checkout/orders/:orderId/confirm
 */
export async function confirmOrder(
  orderId,
  body
) {
  const metadata = {
    ...(
      body.metadata ??
      {}
    ),

    ...(
      body.checkoutId
        ? {
            checkoutId:
              body.checkoutId,
          }
        : {}
    ),
  };

  const result =
    await CONFIRM_ORDER_PAID(
      {
        orderId,

        paymentProvider:
          body
            .paymentProvider,

        paymentIntentId:
          body
            .paymentIntentId,

        checkoutId:
          body.checkoutId,

        paymentMethod:
          body
            .paymentMethod,

        amountPaidCents:
          body
            .amountPaidCents,

        metadata,

        currencyCode:
          body.currency,
      }
    );

  if (
    result.eventSlug &&
    !result.alreadyConfirmed
  ) {
    emitInventoryUpdated({
      eventSlug:
        result.eventSlug,

      reason:
        'order_paid',

      orderId:
        result.orderId,
    });
  }

  return result;
}

/**
 * UUID validation for real numbered seats.
 */
function isUuid(
  value
) {
  return (
    typeof value ===
      'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

/**
 * Builds a short human-friendly order code.
 */
function orderCode(
  orderId,
  eventSlug
) {
  const eventToken =
    eventSlug
      .replace(
        /[^a-zA-Z0-9]/g,
        ''
      )
      .toUpperCase()
      .slice(
        0,
        6
      ) ||
    'EVT';

  const orderToken =
    orderId
      .replace(
        /-/g,
        ''
      )
      .slice(
        0,
        8
      )
      .toUpperCase();

  return `${eventToken}-${orderToken}`;
}

/**
 * UTC datetime for pending order expiry.
 */
function expirationDate() {
  const date =
    new Date();

  date.setMinutes(
    date.getMinutes() +
      DEFAULT_EXPIRATION_MINUTES
  );

  return date;
}

/**
 * GET /api/public/checkout/orders/:orderId/status
 */
export async function getOrderStatus(
  orderId
) {
  return GET_ORDER_STATUS(
    orderId
  );
}
/**
 * GET /api/public/checkout/orders/:orderId
 *
 * Returns the authoritative checkout detail
 * for an already-created order.
 *
 * This endpoint is used by the payment flow
 * after the pending reservation already exists.
 *
 * IMPORTANT:
 *
 * Pricing and items come directly from SQL.
 * Browser/sessionStorage values are never used
 * as payment authority.
 */
export async function getOrder(
  orderId
) {
  const order =
    await GET_CHECKOUT_ORDER_BY_ID(
      orderId
    );

  /**
   * Paid orders can still be returned so the
   * frontend can redirect to the successful
   * result instead of trying to create another
   * payment.
   */
  if (
    order.status ===
    'paid'
  ) {
    return order;
  }

  /**
   * Cancelled orders cannot continue through
   * checkout.
   */
  if (
    order.status ===
    'cancelled'
  ) {
    throw createHttpError(
      'Order has been cancelled',
      409,
      'ORDER_CANCELLED'
    );
  }

  /**
   * Refunded orders cannot be reused for
   * another payment.
   */
  if (
    order.status ===
    'refunded'
  ) {
    throw createHttpError(
      'Order has been refunded',
      409,
      'ORDER_REFUNDED'
    );
  }

  /**
   * Checkout only works with pending orders.
   */
  if (
    order.status !==
    'pending'
  ) {
    throw createHttpError(
      'Order is not available for checkout',
      409,
      'ORDER_NOT_PENDING'
    );
  }

  /**
   * A pending reservation must still be active.
   */
  if (
    order.expiresAt != null &&
    new Date(
      order.expiresAt
    ).getTime() <=
      Date.now()
  ) {
    throw createHttpError(
      'Order reservation has expired',
      409,
      'ORDER_EXPIRED'
    );
  }

  /**
   * Defensive validation.
   *
   * A checkout without items must never reach
   * the payment provider.
   */
  if (
    !Array.isArray(
      order.items
    ) ||
    order.items.length ===
      0
  ) {
    throw createHttpError(
      'Order does not contain checkout items',
      409,
      'ORDER_ITEMS_EMPTY'
    );
  }

  /**
   * The database total must be valid before
   * payment checkout creation.
   */
  const totalCents =
    Number(
      order.pricing
        ?.totalCents ??
        0
    );

  if (
    !Number.isFinite(
      totalCents
    ) ||
    totalCents <=
      0
  ) {
    throw createHttpError(
      'Order total is invalid',
      409,
      'ORDER_TOTAL_INVALID'
    );
  }

  return order;
}