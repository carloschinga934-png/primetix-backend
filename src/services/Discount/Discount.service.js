import {
  LIST_DISCOUNTS,
  GET_DISCOUNT_BY_ID,
  GET_DISCOUNT_CODES,
  LIST_DISCOUNT_EVENTS,
  GET_DISCOUNT_EVENT_STATE,
  GET_EVENT_LOCALITY,
  INSERT_DISCOUNT,
  UPDATE_DISCOUNT,
  DELETE_DISCOUNT,
  GET_PUBLIC_DISCOUNT_EVENT,
GET_PUBLIC_EVENT_DISCOUNTS,
GET_PUBLIC_DISCOUNT_CODE,
GET_PUBLIC_LOCALITY_PRICE,
REDEEM_PUBLIC_DISCOUNT,
} from '../../database/queries/discountQueries.js';

import {
  GET_CHECKOUT_ORDER_BY_ID,
} from '../../database/queries/checkoutQueries.js';

/**
 * Creates an application error.
 */
function createHttpError(
  message,
  status,
  code,
  details = null
) {
  const error = new Error(message);

  error.status = status;
  error.code = code;

  if (details) {
    error.details = details;
  }

  return error;
}

const EDITABLE_EVENT_STATUSES = [
  'draft',
  'on_sale',
];

/**
 * Converts a DB row to the public/admin
 * discount response format.
 */
function mapDiscount(
  row,
  codesTokens = []
) {
  return {
    id:
      String(row.id),

    eventId:
      row.eventId,

    eventSlug:
      row.eventSlug,

    eventName:
      row.eventName,

    concept:
      row.concept,

    discountType:
      row.discountType,

    percentageRate:
      row.percentageRate == null
        ? null
        : Number(
            row.percentageRate
          ),

    fixedAmount:
      row.fixedAmount == null
        ? null
        : Number(
            row.fixedAmount
          ),

    buyQty:
      row.buyQty == null
        ? null
        : Number(
            row.buyQty
          ),

    freeQty:
      row.freeQty == null
        ? null
        : Number(
            row.freeQty
          ),

    sectionId:
      row.sectionId ?? null,

    sectionName:
      row.sectionName ?? null,

    maxAppPerSale:
      row.maxAppPerSale == null
        ? null
        : Number(
            row.maxAppPerSale
          ),

    startDate:
      row.startDate,

    endDate:
      row.endDate,

    salesDescription:
      row.salesDescription ?? null,

    isActive:
      Boolean(
        row.isActive
      ),

    createdAt:
      row.createdAt,

    updatedAt:
      row.updatedAt,

    createdBy:
      row.createdBy ?? null,

    codesTokens,
  };
}

/**
 * Returns codes/tokens in response format.
 */
function mapCodes(
  rows
) {
  return rows.map(
    (row) => ({
      id:
        String(row.id),

      code:
        row.code,

      maxUses:
        row.maxUses == null
          ? null
          : Number(
              row.maxUses
            ),

      useCount:
        Number(
          row.useCount ?? 0
        ),

      lastUsedAt:
        row.lastUsedAt ?? null,

      lastOrderId:
        row.lastOrderId ?? null,

      createdAt:
        row.createdAt,
    })
  );
}

/**
 * Checks whether the target event
 * exists and can be edited.
 */
async function validateEditableEvent(
  eventId
) {
  const result =
    await GET_DISCOUNT_EVENT_STATE(
      eventId
    );

  if (!result.recordset.length) {
    throw createHttpError(
      'Event not found',
      404,
      'EVENT_NOT_FOUND'
    );
  }

  const event =
    result.recordset[0];

  if (
    !EDITABLE_EVENT_STATUSES.includes(
      event.statusCode
    )
  ) {
    throw createHttpError(
      'Discounts cannot be modified for this event status',
      409,
      'EVENT_NOT_EDITABLE',
      {
        status:
          event.statusCode,
      }
    );
  }

  return event;
}

/**
 * Verifies that sectionId belongs
 * to the event venue.
 */
async function validateSection(
  eventId,
  sectionId
) {
  if (!sectionId) {
    return;
  }

  const result =
    await GET_EVENT_LOCALITY(
      eventId,
      sectionId
    );

  if (!result.recordset.length) {
    throw createHttpError(
      'Section does not belong to the event venue',
      400,
      'INVALID_SECTION'
    );
  }
}

/**
 * GET /api/v1/admin/discounts
 */
export async function listDiscounts(
  query
) {
  const result =
    await LIST_DISCOUNTS({
      eventId:
        query.eventId,

      discountType:
        query.type ?? null,

      onlyActive:
        query.onlyActive === true ||
        query.onlyActive === 'true',
    });

  const data = [];

  for (
    const row
    of result.recordset
  ) {
    let codesTokens = [];

    if (
      row.discountType ===
        'code' ||
      row.discountType ===
        'token'
    ) {
      const codesResult =
        await GET_DISCOUNT_CODES(
          row.id
        );

      codesTokens =
        mapCodes(
          codesResult.recordset
        );
    }

    data.push(
      mapDiscount(
        row,
        codesTokens
      )
    );
  }

  return {
    items: data,
    total: data.length,
  };
}

/**
 * GET /api/v1/admin/discounts/:id
 */
export async function getDiscountById(
  discountId
) {
  const result =
    await GET_DISCOUNT_BY_ID(
      discountId
    );

  if (!result.recordset.length) {
    throw createHttpError(
      'Discount not found',
      404,
      'DISCOUNT_NOT_FOUND'
    );
  }

  const row =
    result.recordset[0];

  let codesTokens = [];

  if (
    row.discountType ===
      'code' ||
    row.discountType ===
      'token'
  ) {
    const codesResult =
      await GET_DISCOUNT_CODES(
        discountId
      );

    codesTokens =
      mapCodes(
        codesResult.recordset
      );
  }

  return mapDiscount(
    row,
    codesTokens
  );
}

/**
 * GET /api/v1/admin/discounts/events
 */
export async function listDiscountEvents(
  query
) {
  const result =
    await LIST_DISCOUNT_EVENTS({
      status:
        query.status ?? null,
    });

  return {
    items:
      result.recordset.map(
        (row) => ({
          id:
            row.id,

          slug:
            row.slug,

          name:
            row.name,

          status: {
            code:
              row.statusCode,

            name:
              row.statusName,
          },

          startsAt:
            row.startsAt,

          endsAt:
            row.endsAt,

          editable:
            EDITABLE_EVENT_STATUSES
              .includes(
                row.statusCode
              ),
        })
      ),
  };
}

/**
 * POST /api/v1/admin/discounts
 */
export async function createDiscount(
  req
) {
  const body =
    req.body;

  await validateEditableEvent(
    body.eventId
  );

  await validateSection(
    body.eventId,
    body.sectionId
  );

  const createdBy =
    req.user?.id ?? null;

  try {
    const result =
      await INSERT_DISCOUNT({
        eventId:
          body.eventId,

        concept:
          body.concept,

        discountType:
          body.discountType,

        percentageRate:
          body.percentageRate ??
          null,

        fixedAmount:
          body.fixedAmount ??
          null,

        buyQty:
          body.buyQty ??
          null,

        freeQty:
          body.freeQty ??
          null,

        sectionId:
          body.sectionId ??
          null,

        maxAppPerSale:
          body.maxAppPerSale ??
          null,

        startDate:
          new Date(
            body.startDate
          ),

        endDate:
          new Date(
            body.endDate
          ),

        salesDescription:
          body.salesDescription ??
          null,

        createdBy,

        codesTokens:
          body.codesTokens ??
          [],
      });

    return await getDiscountById(
      result.id
    );
  } catch (error) {
    if (
      error.number === 2601 ||
      error.number === 2627
    ) {
      throw createHttpError(
        'A duplicate discount code or token was provided',
        409,
        'DISCOUNT_CODE_CONFLICT'
      );
    }

    throw error;
  }
}

/**
 * PUT /api/v1/admin/discounts/:id
 */
export async function updateDiscount(
  discountId,
  body
) {
  const existing =
    await getDiscountById(
      discountId
    );

  await validateEditableEvent(
    body.eventId
  );

  await validateSection(
    body.eventId,
    body.sectionId
  );

  try {
    await UPDATE_DISCOUNT({
      discountId,

      eventId:
        body.eventId,

      concept:
        body.concept,

      discountType:
        body.discountType,

      percentageRate:
        body.percentageRate ??
        null,

      fixedAmount:
        body.fixedAmount ??
        null,

      buyQty:
        body.buyQty ??
        null,

      freeQty:
        body.freeQty ??
        null,

      sectionId:
        body.sectionId ??
        null,

      maxAppPerSale:
        body.maxAppPerSale ??
        null,

      startDate:
        new Date(
          body.startDate
        ),

      endDate:
        new Date(
          body.endDate
        ),

      salesDescription:
        body.salesDescription ??
        null,

      codesTokens:
        body.codesTokens ??
        [],
    });

    return await getDiscountById(
      discountId
    );
  } catch (error) {
    if (
      error.number === 2601 ||
      error.number === 2627
    ) {
      throw createHttpError(
        'A duplicate discount code or token was provided',
        409,
        'DISCOUNT_CODE_CONFLICT'
      );
    }

    if (
      error.number === 547
    ) {
      throw createHttpError(
        'Discount update violates a database constraint',
        409,
        'DISCOUNT_CONSTRAINT_CONFLICT'
      );
    }

    throw error;
  }
}

/**
 * DELETE /api/v1/admin/discounts/:id
 */
export async function deleteDiscount(
  discountId,
  req
) {
  const existing =
    await getDiscountById(
      discountId
    );

  await validateEditableEvent(
    existing.eventId
  );

  const deletedBy =
    req.user?.id ?? null;

  const result =
    await DELETE_DISCOUNT({
      discountId,
      deletedBy,
    });

  if (!result.recordset.length) {
    throw createHttpError(
      'Discount not found',
      404,
      'DISCOUNT_NOT_FOUND'
    );
  }

  return true;
}
/**
 * GET /api/public/events/:slug/discounts
 */
export async function getPublicEventDiscounts(
  slug,
  query
) {
  const eventResult =
    await GET_PUBLIC_DISCOUNT_EVENT(
      slug
    );

  if (!eventResult.recordset.length) {
    throw createHttpError(
      'Event not found',
      404,
      'EVENT_NOT_FOUND'
    );
  }

  const result =
    await GET_PUBLIC_EVENT_DISCOUNTS({
      slug,

      discountType:
        query.type ?? null,

      sectionId:
        query.section ?? null,
    });

  const items =
    result.recordset.map(
      (row) => ({
        id:
          String(row.id),

        discountType:
          row.discountType,

        concept:
          row.concept,

        percentageRate:
          row.percentageRate == null
            ? null
            : Number(
                row.percentageRate
              ),

        fixedAmount:
          row.fixedAmount == null
            ? null
            : Number(
                row.fixedAmount
              ),

        buyQty:
          row.buyQty == null
            ? null
            : Number(
                row.buyQty
              ),

        freeQty:
          row.freeQty == null
            ? null
            : Number(
                row.freeQty
              ),

        sectionId:
          row.sectionId ?? null,

        sectionName:
          row.sectionName ?? null,

        maxAppPerSale:
          row.maxAppPerSale == null
            ? null
            : Number(
                row.maxAppPerSale
              ),

        salesDescription:
          row.salesDescription ?? null,

        startDate:
          row.startDate,

        endDate:
          row.endDate,
      })
    );

  return {
    items,
    total:
      items.length,
  };
}
/**
 * POST /api/public/checkout/discounts/validate
 *
 * Validates a promotional code/token
 * without consuming it.
 *
 * Prices are always read from the DB.
 */
export async function validatePublicDiscount(
  body
) {
  const normalizedCode =
    body.code
      .trim()
      .toUpperCase();

  const discountResult =
    await GET_PUBLIC_DISCOUNT_CODE({
      eventSlug:
        body.eventSlug,

      code:
        normalizedCode,
    });

  /*
   * Code does not exist for this event.
   */
  if (
    !discountResult.recordset.length
  ) {
    throw createHttpError(
      'Discount code not found',
      404,
      'DISCOUNT_CODE_NOT_FOUND'
    );
  }

  const discount =
    discountResult.recordset[0];

  const now =
    new Date();

  const startDate =
    new Date(
      discount.startDate
    );

  const endDate =
    new Date(
      discount.endDate
    );

  /*
   * Discount is not currently valid.
   */
  if (
    now < startDate ||
    now > endDate
  ) {
    throw createHttpError(
      'Discount is not active',
      400,
      'DISCOUNT_NOT_ACTIVE'
    );
  }

  const maxUses =
    discount.maxUses == null
      ? null
      : Number(
          discount.maxUses
        );

  const useCount =
    Number(
      discount.useCount ?? 0
    );

  /*
   * Token can only be used once.
   */
  if (
    discount.discountType ===
      'token' &&
    useCount >= 1
  ) {
    throw createHttpError(
      'Token has already been used',
      410,
      'TOKEN_ALREADY_USED'
    );
  }

  /*
   * Promotional code has no uses left.
   */
  if (
    maxUses != null &&
    useCount >= maxUses
  ) {
    throw createHttpError(
      'Discount code usage limit reached',
      409,
      'DISCOUNT_CODE_LIMIT_REACHED'
    );
  }

  let subtotalCents = 0;

  const resolvedItems = [];

  /*
   * Resolve every item against
   * backend pricing.
   */
  for (
    const item
    of body.items
  ) {
    const priceResult =
      await GET_PUBLIC_LOCALITY_PRICE({
        eventId:
          discount.eventId,

        localityId:
          item.sectionId,
      });

    if (
      !priceResult.recordset.length
    ) {
      throw createHttpError(
        'Locality is not available for this event',
        400,
        'INVALID_LOCALITY',
        {
          sectionId:
            item.sectionId,
        }
      );
    }

    const priceRow =
      priceResult.recordset[0];

    const quantity =
      Number(
        item.quantity
      );

    const effectivePriceCents =
      Number(
        priceRow.effectivePriceCents
      );

    const maxPerOrder =
      priceRow.maxPerOrder == null
        ? null
        : Number(
            priceRow.maxPerOrder
          );

    if (
      maxPerOrder != null &&
      quantity > maxPerOrder
    ) {
      throw createHttpError(
        'Quantity exceeds the maximum allowed per order',
        400,
        'MAX_PER_ORDER_EXCEEDED',
        {
          sectionId:
            item.sectionId,

          maxPerOrder,
        }
      );
    }

    const lineSubtotalCents =
      effectivePriceCents *
      quantity;

    subtotalCents +=
      lineSubtotalCents;

    resolvedItems.push({
      sectionId:
        item.sectionId,

      localityName:
        priceRow.localityName,

      tierId:
        priceRow.tierId,

      tierCode:
        priceRow.tierCode,

      tierName:
        priceRow.tierName,

      quantity,

      unitPriceCents:
        effectivePriceCents,

      subtotalCents:
        lineSubtotalCents,

      currencyId:
        priceRow.currencyId,
    });
  }

  /*
   * Defensive check.
   */
  if (
    subtotalCents <= 0
  ) {
    throw createHttpError(
      'Cart subtotal must be greater than zero',
      400,
      'INVALID_CART_SUBTOTAL'
    );
  }

  let discountAmountCents = 0;

  /*
   * code/token discounts currently
   * use PercentageRate according
   * to dbo.Discounts constraints.
   */
  if (
    discount.discountType ===
      'code' ||
    discount.discountType ===
      'token'
  ) {
    const percentageRate =
      Number(
        discount.percentageRate
      );

    discountAmountCents =
      Math.round(
        subtotalCents *
        (
          percentageRate /
          100
        )
      );
  } else {
    throw createHttpError(
      'Discount type cannot be validated with a code',
      400,
      'INVALID_DISCOUNT_TYPE'
    );
  }

  /*
   * Never allow discount to exceed
   * the current subtotal.
   */
  discountAmountCents =
    Math.min(
      discountAmountCents,
      subtotalCents
    );

  const totalCents =
    subtotalCents -
    discountAmountCents;

  return {
    valid: true,

    discount: {
      id:
        String(
          discount.discountId
        ),

      codeId:
        String(
          discount.discountCodeId
        ),

      code:
        discount.code,

      concept:
        discount.concept,

      discountType:
        discount.discountType,

      percentageRate:
        discount.percentageRate == null
          ? null
          : Number(
              discount.percentageRate
            ),

      maxUses,

      useCount,

      remainingUses:
        maxUses == null
          ? null
          : Math.max(
              maxUses -
              useCount,
              0
            ),
    },

    pricing: {
      subtotalCents,

      discountAmountCents,

      totalCents,
    },

    items:
      resolvedItems,
  };
}
/**
 * Redeems an already validated
 * public discount.
 */
export async function redeemPublicDiscount(
  orderId,
  body
) {
  /*
   * 1. Read the order first.
   */
  const order =
    await GET_CHECKOUT_ORDER_BY_ID(
      orderId
    );

  /*
   * 2. Validate/recalculate the discount
   *    using backend prices.
   */
  const validation =
    await validatePublicDiscount({
      eventSlug:
        order.eventSlug,

      code:
        body.code,

      items:
        order.items,
    });

  /*
   * 3. Redeem using the amount calculated
   *    by the server.
   */
  const result =
    await REDEEM_PUBLIC_DISCOUNT({
      orderId,

      code:
        body.code,

      discountAmountCents:
        validation.pricing
          .discountAmountCents,

      appliedUnits:
        order.items.reduce(
          (
            total,
            item
          ) =>
            total +
            Number(
              item.quantity
            ),
          0
        ),

      sectionId:
        order.items.length === 1
          ? order.items[0]
              .sectionId
          : null,
    });

  return {
    redemptionId:
      String(
        result.redemptionId
      ),

    redeemedAt:
      result.redeemedAt,

    discount: {
      id:
        String(
          result.discountId
        ),

      codeId:
        String(
          result.discountCodeId
        ),

      code:
        result.code,

      discountType:
        result.discountType,

      useCount:
        result.useCount,
    },

    pricing: {
      subtotalCents:
        result.subtotalCents,

      discountAmountCents:
        result.discountAmountCents,

      totalCents:
        result.totalCents,
    },
  };
}
