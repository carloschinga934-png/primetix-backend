import {
  randomBytes,
  randomUUID,
} from 'crypto';

import sql from 'mssql';

import {
  AppError,
} from '../../utils/AppError.js';

import {
  connectDB,
  resetDBPool,
} from '../../config/db.js';

/**
 * Resolves the public event that an
 * order will belong to.
 */
export async function GET_EVENT_BY_SLUG(
  slug
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'slug',
    sql.NVarChar(100),
    slug
  );

  return request.query(`
    SELECT TOP (1)
      e.Id AS eventId,
      e.Slug AS eventSlug,
      e.Name AS eventName,
      e.CurrencyId AS currencyId

    FROM dbo.Events e

    WHERE
      e.Slug = @slug
      AND e.IsDeleted = 0;
  `);
}

/**
 * Resolves the locality + pricing for a
 * public tier code.
 */
export async function GET_TIER_LOCALITY_BY_TIER_CODE({
  eventSlug,
  tierCode,
}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'eventSlug',
    sql.NVarChar(100),
    eventSlug
  );

  request.input(
    'tierCode',
    sql.NVarChar(50),
    tierCode
  );

  return request.query(`
    SELECT TOP (1)
      v.TierId AS tierId,
      v.EventId AS eventId,

      v.TierCode AS tierCode,
      v.TierName AS tierName,

      v.LocalityId AS localityId,
      v.LocalityName AS localityName,

      v.PriceCents AS tierPriceCents,
      v.EffectivePriceCents AS effectivePriceCents,

      v.CurrencyId AS currencyId,
      v.MaxPerOrder AS maxPerOrder,

      v.SectionTypeId AS sectionTypeId,
      v.LocalityColor AS localityColor

    FROM dbo.vw_TiersWithLocalities v

    INNER JOIN dbo.Events e
      ON e.Id = v.EventId

    WHERE
      e.Slug = @eventSlug
      AND e.IsDeleted = 0

      AND v.TierCode = @tierCode
      AND v.TierIsActive = 1
      AND v.TierIsPublic = 1

    ORDER BY
      v.DisplayOrder ASC;
  `);
}

/**
 * Resolves the authoritative service fee
 * configuration for a Tier.
 */
export async function GET_TIER_SERVICE_FEE_BY_ID({
  eventId,
  tierId,
}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'tierId',
    sql.UniqueIdentifier,
    tierId
  );

  return request.query(`
    SELECT TOP (1)
      t.Id AS tierId,
      t.ServiceFeeType AS serviceFeeType,
      t.ServiceFeeValue AS serviceFeeValue

    FROM dbo.Tiers t

    WHERE
      t.Id = @tierId
      AND t.EventId = @eventId
      AND t.IsActive = 1;
  `);
}

/**
 * Persists a pending order and its items
 * inside a single transaction.
 */
export async function INSERT_ORDER_WITH_ITEMS({
  orderId,
  code,
  eventId,
  customerId,
  orderStatusId,
  currencyId,
  subtotalCents,
  discountCents,
  feeCents,
  taxCents,
  totalCents,
  sourceChannel,
  metadataJson,
  expiresAt,
  items,
}) {
  const pool =
    await connectDB();

  const transaction =
    new sql.Transaction(
      pool
    );

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    const orderRequest =
      new sql.Request(
        transaction
      );

    orderRequest.input(
      'orderId',
      sql.UniqueIdentifier,
      orderId
    );

    orderRequest.input(
      'code',
      sql.NVarChar(50),
      code
    );

    orderRequest.input(
      'eventId',
      sql.UniqueIdentifier,
      eventId
    );

    orderRequest.input(
      'customerId',
      sql.UniqueIdentifier,
      customerId ??
        null
    );

    orderRequest.input(
      'orderStatusId',
      sql.Int,
      orderStatusId
    );

    orderRequest.input(
      'currencyId',
      sql.Int,
      currencyId
    );

    orderRequest.input(
      'subtotalCents',
      sql.BigInt,
      subtotalCents
    );

    orderRequest.input(
      'discountCents',
      sql.BigInt,
      discountCents
    );

    orderRequest.input(
      'feeCents',
      sql.BigInt,
      feeCents
    );

    orderRequest.input(
      'taxCents',
      sql.BigInt,
      taxCents
    );

    orderRequest.input(
      'totalCents',
      sql.BigInt,
      totalCents
    );

    orderRequest.input(
      'sourceChannel',
      sql.NVarChar(50),
      sourceChannel ??
        null
    );

    orderRequest.input(
      'metadataJson',
      sql.NVarChar(
        sql.MAX
      ),
      metadataJson ??
        null
    );

    orderRequest.input(
      'expiresAt',
      sql.DateTime2,
      expiresAt ??
        null
    );

    const orderResult =
      await orderRequest.query(`
        INSERT INTO dbo.Orders (
          Id,
          Code,
          EventId,
          CustomerId,
          OrderStatusId,
          CurrencyId,
          SubtotalCents,
          DiscountCents,
          FeeCents,
          TaxCents,
          TotalCents,
          SourceChannel,
          MetadataJson,
          ExpiresAt,
          PlacedAt,
          CreatedAt,
          UpdatedAt,
          IsDeleted
        )

        OUTPUT
          INSERTED.Id AS orderId,
          INSERTED.Code AS code,
          INSERTED.CustomerId AS customerId,
          INSERTED.PlacedAt AS placedAt

        VALUES (
          @orderId,
          @code,
          @eventId,
          @customerId,
          @orderStatusId,
          @currencyId,
          @subtotalCents,
          @discountCents,
          @feeCents,
          @taxCents,
          @totalCents,
          @sourceChannel,
          @metadataJson,
          @expiresAt,
          SYSUTCDATETIME(),
          SYSUTCDATETIME(),
          SYSUTCDATETIME(),
          0
        );
      `);

    for (
      const item
      of items
    ) {
      const itemRequest =
        new sql.Request(
          transaction
        );

      const seated =
        Number(
          item.sectionTypeId
        ) === 2;

      const storedQuantity =
        seated
          ? 0
          : Number(
              item.quantity
            );

      const storedSeatIdsJson =
        seated
          ? item.seatIdsJson
          : null;

      const storedSubtotalCents =
        seated
          ? 0
          : Number(
              item.subtotalCents
            );

      itemRequest.input(
        'id',
        sql.UniqueIdentifier,
        item.itemId
      );

      itemRequest.input(
        'orderId',
        sql.UniqueIdentifier,
        orderId
      );

      itemRequest.input(
        'sectionTypeId',
        sql.Int,
        item.sectionTypeId
      );

      itemRequest.input(
        'sectionId',
        sql.NVarChar(100),
        item.sectionId
      );

      itemRequest.input(
        'sectionNameSnapshot',
        sql.NVarChar(200),
        item.sectionNameSnapshot
      );

      itemRequest.input(
        'sectionColorSnapshot',
        sql.NVarChar(20),
        item.sectionColorSnapshot
      );

      itemRequest.input(
        'quantity',
        sql.Int,
        storedQuantity
      );

      itemRequest.input(
        'seatIdsJson',
        sql.NVarChar(
          sql.MAX
        ),
        storedSeatIdsJson ??
          null
      );

      itemRequest.input(
        'seatLabels',
        sql.NVarChar(
          sql.MAX
        ),
        item.seatLabels ??
          null
      );

      itemRequest.input(
        'unitPriceCents',
        sql.BigInt,
        item.unitPriceCents
      );

      itemRequest.input(
        'subtotalCents',
        sql.BigInt,
        storedSubtotalCents
      );

      itemRequest.input(
        'tierId',
        sql.UniqueIdentifier,
        item.tierId ??
          null
      );

      itemRequest.input(
        'tierNameSnapshot',
        sql.NVarChar(100),
        item.tierNameSnapshot ??
          null
      );

      itemRequest.input(
        'tierCodeSnapshot',
        sql.NVarChar(50),
        item.tierCodeSnapshot ??
          null
      );

      await itemRequest.query(`
        INSERT INTO dbo.OrderItems (
          Id,
          OrderId,
          SectionTypeId,
          SectionId,
          SectionNameSnapshot,
          SectionColorSnapshot,
          Quantity,
          SeatIdsJson,
          SeatLabels,
          UnitPriceCents,
          SubtotalCents,
          TierId,
          TierNameSnapshot,
          TierCodeSnapshot,
          CreatedAt
        )

        VALUES (
          @id,
          @orderId,
          @sectionTypeId,
          @sectionId,
          @sectionNameSnapshot,
          @sectionColorSnapshot,
          @quantity,
          @seatIdsJson,
          @seatLabels,
          @unitPriceCents,
          @subtotalCents,
          @tierId,
          @tierNameSnapshot,
          @tierCodeSnapshot,
          SYSUTCDATETIME()
        );
      `);

      /**
       * Event-specific inventory for numbered seats.
       *
       * dbo.Seats is physical Venue state.
       * dbo.EventSeatInventory is commercial Event state.
       */
      if (seated) {
        const seatIds =
          parseJsonList(
            storedSeatIdsJson
          );

        if (
          seatIds.length !==
          Number(item.quantity)
        ) {
          throw new AppError(
            'Every seated ticket requires a real seat',
            400,
            'SEATS_REQUIRED'
          );
        }

        const normalizedIds =
          seatIds.map(
            (seatId) =>
              String(seatId)
          );

        if (
          normalizedIds.some(
            (seatId) =>
              !isUuid(seatId)
          )
        ) {
          throw new AppError(
            'Invalid seat identifier',
            400,
            'INVALID_SEAT_ID'
          );
        }

        if (
          new Set(
            normalizedIds.map(
              (seatId) =>
                seatId.toLowerCase()
            )
          ).size !==
          normalizedIds.length
        ) {
          throw new AppError(
            'The same seat cannot be selected more than once',
            409,
            'DUPLICATE_SEAT_SELECTION'
          );
        }

        for (
          const seatId
          of normalizedIds
        ) {
          const seatRequest =
            new sql.Request(
              transaction
            );

          seatRequest.input(
            'eventId',
            sql.UniqueIdentifier,
            eventId
          );

          seatRequest.input(
            'seatId',
            sql.UniqueIdentifier,
            seatId
          );

          seatRequest.input(
            'localityId',
            sql.UniqueIdentifier,
            item.sectionId
          );

          seatRequest.input(
            'orderId',
            sql.UniqueIdentifier,
            orderId
          );

          seatRequest.input(
            'heldUntil',
            sql.DateTime2,
            expiresAt ??
              null
          );

          const seatResult =
            await seatRequest.query(`
              SELECT TOP (1)
                s.Id AS seatId,
                s.Status AS physicalStatus

              FROM dbo.Seats s WITH (
                UPDLOCK,
                HOLDLOCK
              )

              INNER JOIN dbo.Localities l
                ON l.Id = s.LocalityId
                AND l.IsDeleted = 0

              INNER JOIN dbo.Events e
                ON e.Id = @eventId
                AND e.IsDeleted = 0
                AND e.VenueId = l.VenueId

              WHERE
                s.Id = @seatId
                AND s.LocalityId = @localityId
                AND s.IsDeleted = 0;
            `);

          if (
            !seatResult
              .recordset
              .length
          ) {
            throw new AppError(
              'Seat does not belong to this event/locality',
              409,
              'INVALID_EVENT_SEAT'
            );
          }

          const physicalStatus =
            String(
              seatResult
                .recordset[0]
                .physicalStatus ??
                ''
            ).toLowerCase();

          if (
            physicalStatus !==
            'available'
          ) {
            throw new AppError(
              'Seat is not physically available',
              409,
              'SEAT_UNAVAILABLE'
            );
          }

          await seatRequest.query(`
            DELETE FROM dbo.EventSeatInventory

            WHERE
              EventId = @eventId
              AND SeatId = @seatId
              AND Status = 'held'
              AND HeldUntil IS NOT NULL
              AND HeldUntil <= SYSUTCDATETIME();
          `);

          const inventoryResult =
            await seatRequest.query(`
              SELECT TOP (1)
                Id,
                Status,
                OrderId,
                HeldUntil

              FROM dbo.EventSeatInventory WITH (
                UPDLOCK,
                HOLDLOCK
              )

              WHERE
                EventId = @eventId
                AND SeatId = @seatId;
            `);

          if (
            inventoryResult
              .recordset
              .length
          ) {
            throw new AppError(
              'Seat is already reserved or sold',
              409,
              'SEAT_UNAVAILABLE'
            );
          }

          try {
            await seatRequest.query(`
              INSERT INTO dbo.EventSeatInventory (
                Id,
                EventId,
                SeatId,
                OrderId,
                Status,
                HeldUntil,
                CreatedAt,
                UpdatedAt
              )

              VALUES (
                NEWID(),
                @eventId,
                @seatId,
                @orderId,
                'held',
                @heldUntil,
                SYSUTCDATETIME(),
                SYSUTCDATETIME()
              );
            `);
          } catch (error) {
            if (
              error.number === 2601 ||
              error.number === 2627
            ) {
              throw new AppError(
                'Seat is already reserved or sold',
                409,
                'SEAT_UNAVAILABLE'
              );
            }

            throw error;
          }
        }
      }
    }

    await transaction.commit();

    return {
      orderId:
        orderResult
          .recordset[0]
          .orderId,

      code:
        orderResult
          .recordset[0]
          .code,

      customerId:
        orderResult
          .recordset[0]
          .customerId ??
        null,

      placedAt:
        orderResult
          .recordset[0]
          .placedAt,
    };
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {
      // Ignore rollback error.
    }

    throw error;
  }
}

/**
 * Marks an order as paid and emits its
 * tickets atomically.
 *
 * Safe to call more than once.
 */
export async function CONFIRM_ORDER_PAID({
  orderId,
  paymentProvider,
  paymentIntentId,
  checkoutId,
  paymentMethod,
  amountPaidCents,
  metadata,
  currencyCode,
}) {
  const pool =
    await connectDB();

  const order =
    await loadOrder(
      pool,
      orderId
    );

  if (
    order.orderStatusId ===
      1 &&
    order.expiresAt != null &&
    new Date(
      order.expiresAt
    ).getTime() <=
      Date.now()
  ) {
    throw new AppError(
      'Order reservation has expired',
      409,
      'ORDER_EXPIRED'
    );
  }

  if (
    order.orderStatusId ===
    3
  ) {
    throw new AppError(
      'Order has been cancelled',
      409,
      'ORDER_CANCELLED'
    );
  }

  if (
    order.orderStatusId ===
    4
  ) {
    throw new AppError(
      'Order has been refunded',
      409,
      'ORDER_REFUNDED'
    );
  }

  /**
   * Idempotent confirmation.
   */
  if (
    order.orderStatusId ===
      2 &&
    order.paymentIntentId !=
      null
  ) {
    if (
      order.paymentIntentId ===
      paymentIntentId
    ) {
      const existing =
        await GET_CONFIRMED_ORDER(
          pool,
          orderId
        );

      return {
        ...existing,

        alreadyConfirmed:
          true,
      };
    }

    throw new AppError(
      'Order has already been paid',
      409,
      'ORDER_ALREADY_PAID'
    );
  }

  const orderItems =
    await loadOrderItems(
      pool,
      orderId
    );

  /**
   * Every paid order must have a Customer.
   */
  if (!order.customerId) {
    throw new AppError(
      'Order does not have an associated customer',
      409,
      'ORDER_CUSTOMER_REQUIRED'
    );
  }

  const metadataJson =
    mergeOrderMetadata(
      order.metadataJson,
      metadata
    );

  const transaction =
    new sql.Transaction(
      pool
    );

  let txStarted =
    false;

  try {
    await transaction.begin();
    txStarted = true;

    const seatedSeatIds =
      orderItems.flatMap(
        (item) =>
          Number(
            item.sectionTypeId
          ) === 2
            ? parseJsonList(
                item.seatIdsJson
              )
            : []
      );

    if (
      seatedSeatIds.length >
      0
    ) {
      const inventoryCheckRequest =
        new sql.Request(
          transaction
        );

      inventoryCheckRequest.input(
        'eventId',
        sql.UniqueIdentifier,
        order.eventId
      );

      inventoryCheckRequest.input(
        'orderId',
        sql.UniqueIdentifier,
        orderId
      );

      const inventoryCheck =
        await inventoryCheckRequest.query(`
          SELECT
            COUNT(*) AS heldSeats

          FROM dbo.EventSeatInventory WITH (
            UPDLOCK,
            HOLDLOCK
          )

          WHERE
            EventId = @eventId
            AND OrderId = @orderId
            AND Status = 'held'
            AND (
              HeldUntil IS NULL
              OR HeldUntil >
                SYSUTCDATETIME()
            );
        `);

      const heldSeats =
        Number(
          inventoryCheck
            .recordset?.[0]
            ?.heldSeats ??
            0
        );

      if (
        heldSeats !==
        seatedSeatIds.length
      ) {
        throw new AppError(
          'One or more selected seats are no longer reserved',
          409,
          'SEAT_HOLD_LOST'
        );
      }
    }

    const claimRequest =
      new sql.Request(
        transaction
      );

    claimRequest.input(
      'orderId',
      sql.UniqueIdentifier,
      orderId
    );

    claimRequest.input(
      'paymentProvider',
      sql.NVarChar(50),
      paymentProvider
    );

    claimRequest.input(
      'paymentIntentId',
      sql.NVarChar(200),
      paymentIntentId
    );

    claimRequest.input(
      'checkoutId',
      sql.NVarChar(200),
      checkoutId ??
        null
    );

    claimRequest.input(
      'paymentMethod',
      sql.NVarChar(50),
      paymentMethod ??
        null
    );

    claimRequest.input(
      'amountPaidCents',
      sql.BigInt,
      amountPaidCents ??
        null
    );

    claimRequest.input(
      'metadataJson',
      sql.NVarChar(
        sql.MAX
      ),
      metadataJson
    );

    const claimResult =
      await claimRequest.query(`
        UPDATE dbo.Orders

        SET
          OrderStatusId = 2,

          PaymentProvider =
            @paymentProvider,

          PaymentIntentId =
            @paymentIntentId,

          PaymentMethod =
            @paymentMethod,

          MetadataJson =
            @metadataJson,

          Notes = CASE
            WHEN
              @amountPaidCents IS NULL
            THEN Notes

            ELSE CONCAT(
              COALESCE(
                Notes,
                ''
              ),

              ' | paid_cents=',

              CAST(
                @amountPaidCents
                AS NVARCHAR(20)
              ),

              ' checkout=',

              COALESCE(
                @checkoutId,
                ''
              )
            )
          END,

          ConfirmedAt =
            SYSUTCDATETIME(),

          PaidAt =
            SYSUTCDATETIME(),

          UpdatedAt =
            SYSUTCDATETIME()

        WHERE
          Id = @orderId

          AND IsDeleted = 0

          AND OrderStatusId = 1

          AND (
            ExpiresAt IS NULL
            OR ExpiresAt >
              SYSUTCDATETIME()
          );
      `);

    const claimed =
      normalizeAffectedRows(
        claimResult.rowsAffected
      ) > 0;

    /**
     * Another webhook/request may have confirmed
     * the order while we were processing it.
     */
    if (!claimed) {
      await transaction.commit();

      txStarted =
        false;

      const current =
        await loadOrder(
          pool,
          orderId
        );

      if (
        current.orderStatusId ===
          2 &&
        current.paymentIntentId ===
          paymentIntentId
      ) {
        const existing =
          await GET_CONFIRMED_ORDER(
            pool,
            orderId
          );

        return {
          ...existing,

          alreadyConfirmed:
            true,
        };
      }

      if (
        current.orderStatusId ===
        3
      ) {
        throw new AppError(
          'Order has been cancelled',
          409,
          'ORDER_CANCELLED'
        );
      }

      if (
        current.orderStatusId ===
        4
      ) {
        throw new AppError(
          'Order has been refunded',
          409,
          'ORDER_REFUNDED'
        );
      }

      if (
        current.orderStatusId ===
          1 &&
        current.expiresAt != null &&
        new Date(
          current.expiresAt
        ).getTime() <=
          Date.now()
      ) {
        throw new AppError(
          'Order reservation has expired',
          409,
          'ORDER_EXPIRED'
        );
      }

      if (
        current.orderStatusId ===
        1
      ) {
        throw new AppError(
          'Order could not be confirmed',
          409,
          'ORDER_CONFIRMATION_CONFLICT'
        );
      }

      throw new AppError(
        'Order has already been paid',
        409,
        'ORDER_ALREADY_PAID'
      );
    }

    if (
      seatedSeatIds.length >
      0
    ) {
      const soldRequest =
        new sql.Request(
          transaction
        );

      soldRequest.input(
        'eventId',
        sql.UniqueIdentifier,
        order.eventId
      );

      soldRequest.input(
        'orderId',
        sql.UniqueIdentifier,
        orderId
      );

      const soldResult =
        await soldRequest.query(`
          UPDATE dbo.EventSeatInventory

          SET
            Status = 'sold',
            HeldUntil = NULL,
            UpdatedAt =
              SYSUTCDATETIME()

          WHERE
            EventId = @eventId
            AND OrderId = @orderId
            AND Status = 'held';
        `);

      const soldSeats =
        normalizeAffectedRows(
          soldResult.rowsAffected
        );

      if (
        soldSeats !==
        seatedSeatIds.length
      ) {
        throw new AppError(
          'Seat inventory could not be confirmed',
          409,
          'SEAT_CONFIRMATION_CONFLICT'
        );
      }
    }

    const tickets =
      [];

    const ticketRequest =
      new sql.Request(
        transaction
      );

    for (
      const item
      of orderItems
    ) {
      const seatIds =
        parseJsonList(
          item.seatIdsJson
        );

      const seatLabels =
        parseJsonList(
          item.seatLabels
        );

      const seated =
        Number(
          item.sectionTypeId
        ) === 2;

      const quantity =
        seated
          ? seatIds.length
          : Number(
              item.quantity
            );

      for (
        let i = 0;
        i < quantity;
        i += 1
      ) {
        const ticketIndex =
          tickets.length;

        const ticketId =
          randomUUID();

        const seatLabel =
          seatLabels[i] ??
          null;

        const qrCode =
          `tkt_${randomBytes(
            12
          ).toString(
            'hex'
          )}`;

        ticketRequest.input(
          `id_${ticketIndex}`,
          sql.UniqueIdentifier,
          ticketId
        );

        ticketRequest.input(
          `orderId_${ticketIndex}`,
          sql.UniqueIdentifier,
          orderId
        );

        ticketRequest.input(
          `customerId_${ticketIndex}`,
          sql.UniqueIdentifier,
          order.customerId
        );

        ticketRequest.input(
          `orderItemId_${ticketIndex}`,
          sql.UniqueIdentifier,
          item.orderItemId
        );

        ticketRequest.input(
          `eventId_${ticketIndex}`,
          sql.UniqueIdentifier,
          order.eventId
        );

        ticketRequest.input(
          `tierId_${ticketIndex}`,
          sql.UniqueIdentifier,
          item.tierId ??
            null
        );

        ticketRequest.input(
          `tierName_${ticketIndex}`,
          sql.NVarChar(100),
          item.tierNameSnapshot ??
            null
        );

        ticketRequest.input(
          `localityId_${ticketIndex}`,
          sql.UniqueIdentifier,
          isUuid(
            item.sectionId
          )
            ? item.sectionId
            : null
        );

        ticketRequest.input(
          `sectionId_${ticketIndex}`,
          sql.NVarChar(100),
          item.sectionId ??
            null
        );

        ticketRequest.input(
          `sectionName_${ticketIndex}`,
          sql.NVarChar(200),
          item.sectionNameSnapshot ??
            null
        );

        ticketRequest.input(
          `seatLabel_${ticketIndex}`,
          sql.NVarChar(50),
          seatLabel
        );

        ticketRequest.input(
          `qr_${ticketIndex}`,
          sql.NVarChar(200),
          qrCode
        );

        ticketRequest.input(
          `price_${ticketIndex}`,
          sql.BigInt,
          item.unitPriceCents
        );

        ticketRequest.input(
          `currencyId_${ticketIndex}`,
          sql.Int,
          order.currencyId
        );

        tickets.push({
          id:
            ticketId,

          seatLabel,

          qrCode,
        });
      }
    }

    if (
      tickets.length >
      0
    ) {
      const values =
        tickets
          .map(
            (_, i) =>
              `(
                @id_${i},
                @orderId_${i},
                @customerId_${i},
                @orderItemId_${i},
                @eventId_${i},
                @tierId_${i},
                @tierName_${i},
                @localityId_${i},
                @sectionId_${i},
                @sectionName_${i},
                @seatLabel_${i},
                @qr_${i},
                @price_${i},
                @currencyId_${i},
                SYSUTCDATETIME(),
                SYSUTCDATETIME(),
                SYSUTCDATETIME(),
                0
              )`
          )
          .join(
            ',\n'
          );

      await ticketRequest.query(`
        INSERT INTO dbo.Tickets (
          Id,
          OrderId,
          CustomerId,
          OrderItemId,
          EventId,
          TierId,
          TierNameSnapshot,
          LocalityId,
          SectionId,
          SectionNameSnapshot,
          SeatLabel,
          QRCode,
          PriceCents,
          CurrencyId,
          IssuedAt,
          CreatedAt,
          UpdatedAt,
          IsDeleted
        )

        VALUES
        ${values};
      `);
    }

    await transaction.commit();

    txStarted =
      false;

    /**
     * IMPORTANT:
     *
     * customerId is returned AFTER the transaction
     * has been committed.
     *
     * The Recurrente webhook can safely use this
     * value to provision the Auth0 account.
     */
    return {
      orderId,

      code:
        order.code,

      eventSlug:
        order.eventSlug,

      customerId:
        order.customerId,

      status:
        'paid',

      alreadyConfirmed:
        false,

      currencyCode:
        currencyCode ??
        null,

      items:
        orderItems.map(
          (item) => {
            const seated =
              Number(
                item.sectionTypeId
              ) === 2;

            const seatIds =
              parseJsonList(
                item.seatIdsJson
              );

            const quantity =
              seated
                ? seatIds.length
                : Number(
                    item.quantity ??
                      0
                  );

            const unitPriceCents =
              Number(
                item.unitPriceCents ??
                  0
              );

            return {
              orderItemId:
                item.orderItemId,

              name:
                item.sectionNameSnapshot,

              quantity,

              unitPriceCents,

              subtotalCents:
                unitPriceCents *
                quantity,
            };
          }
        ),

      tickets,
    };
  } catch (error) {
    if (txStarted) {
      try {
        await transaction.rollback();
      } catch {
        await resetDBPool();
      }
    }

    throw error;
  }
}

/**
 * Loads an order without taking locks.
 */
async function loadOrder(
  source,
  orderId
) {
  const request =
    new sql.Request(
      source
    );

  request.input(
    'orderId',
    sql.UniqueIdentifier,
    orderId
  );

  const result =
    await request.query(`
      SELECT
        o.Id AS orderId,
        o.Code AS code,
        o.EventId AS eventId,
        e.Slug AS eventSlug,
        o.CustomerId AS customerId,
        o.OrderStatusId AS orderStatusId,
        o.CurrencyId AS currencyId,
        o.TotalCents AS totalCents,
        o.PaymentIntentId AS paymentIntentId,
        o.MetadataJson AS metadataJson,
        o.ExpiresAt AS expiresAt

      FROM dbo.Orders o

      INNER JOIN dbo.Events e
        ON e.Id = o.EventId
        AND e.IsDeleted = 0

      WHERE
        o.Id = @orderId
        AND o.IsDeleted = 0;
    `);

  if (
    !result
      .recordset
      .length
  ) {
    throw new AppError(
      'Order not found',
      404,
      'ORDER_NOT_FOUND'
    );
  }

  return result
    .recordset[0];
}

/**
 * Loads the items of an order.
 */
async function loadOrderItems(
  source,
  orderId
) {
  const request =
    new sql.Request(
      source
    );

  request.input(
    'orderId',
    sql.UniqueIdentifier,
    orderId
  );

  const result =
    await request.query(`
      SELECT
        oi.Id AS orderItemId,
        oi.SectionTypeId AS sectionTypeId,
        oi.SectionId AS sectionId,
        oi.SectionNameSnapshot AS sectionNameSnapshot,
        oi.SectionColorSnapshot AS sectionColorSnapshot,
        oi.Quantity AS quantity,
        oi.SeatIdsJson AS seatIdsJson,
        oi.SeatLabels AS seatLabels,
        oi.UnitPriceCents AS unitPriceCents,
        oi.TierId AS tierId,
        oi.TierNameSnapshot AS tierNameSnapshot,
        oi.TierCodeSnapshot AS tierCodeSnapshot

      FROM dbo.OrderItems oi

      WHERE
        oi.OrderId =
          @orderId;
    `);

  return result.recordset;
}

/**
 * Normalizes mssql rowsAffected.
 */
function normalizeAffectedRows(
  rowsAffected
) {
  if (
    rowsAffected ==
    null
  ) {
    return 0;
  }

  return Array.isArray(
    rowsAffected
  )
    ? Number(
        rowsAffected[0] ??
          0
      )
    : Number(
        rowsAffected
      );
}

/**
 * Returns a confirmed order with its
 * emitted tickets.
 *
 * IMPORTANT:
 * customerId is also returned so that an
 * idempotent webhook retry can still continue
 * with post-payment Auth0 provisioning.
 */
async function GET_CONFIRMED_ORDER(
  source,
  orderId
) {
  const request =
    new sql.Request(
      source
    );

  request.input(
    'orderId',
    sql.UniqueIdentifier,
    orderId
  );

  const orderResult =
    await request.query(`
      SELECT
        o.Id AS orderId,
        o.Code AS code,
        e.Slug AS eventSlug,

        o.CustomerId AS customerId,

        o.OrderStatusId AS orderStatusId,
        o.CurrencyId AS currencyId,
        o.PaidAt AS paidAt

      FROM dbo.Orders o

      INNER JOIN dbo.Events e
        ON e.Id = o.EventId
        AND e.IsDeleted = 0

      WHERE
        o.Id = @orderId
        AND o.IsDeleted = 0;
    `);

  if (
    !orderResult
      .recordset
      .length
  ) {
    throw new AppError(
      'Order not found',
      404,
      'ORDER_NOT_FOUND'
    );
  }

  const order =
    orderResult
      .recordset[0];

  const ticketRequest =
    new sql.Request(
      source
    );

  ticketRequest.input(
    'orderId',
    sql.UniqueIdentifier,
    orderId
  );

  const ticketResult =
    await ticketRequest.query(`
      SELECT
        t.Id AS id,
        t.CustomerId AS customerId,
        t.QRCode AS qrCode,
        t.SeatLabel AS seatLabel,
        t.TierNameSnapshot AS tierName,
        t.SectionNameSnapshot AS sectionName,
        t.PriceCents AS priceCents,
        t.Status AS status

      FROM dbo.Tickets t

      WHERE
        t.OrderId = @orderId
        AND t.IsDeleted = 0;
    `);

  return {
    orderId,

    code:
      order.code,

    eventSlug:
      order.eventSlug,

    customerId:
      order.customerId ??
      null,

    status:
      'paid',

    paidAt:
      order.paidAt,

    currencyId:
      order.currencyId,

    items:
      [],

    tickets:
      ticketResult
        .recordset
        .map(
          (ticket) => ({
            id:
              ticket.id,

            customerId:
              ticket.customerId ??
              null,

            qrCode:
              ticket.qrCode,

            seatLabel:
              ticket.seatLabel,

            tierName:
              ticket.tierName,

            sectionName:
              ticket.sectionName,

            priceCents:
              Number(
                ticket.priceCents
              ),

            status:
              ticket.status,
          })
        ),
  };
}

/**
 * Merges stored MetadataJson with new keys.
 */
function mergeOrderMetadata(
  storedJson,
  newMetadata
) {
  let stored = {};

  if (storedJson) {
    try {
      stored =
        JSON.parse(
          storedJson
        );
    } catch {
      stored = {};
    }
  }

  const merged = {
    ...stored,
    ...newMetadata,
  };

  return JSON.stringify(
    merged
  );
}

/**
 * Parses a JSON array string.
 */
function parseJsonList(
  value
) {
  if (!value) {
    return [];
  }

  try {
    const parsed =
      JSON.parse(
        value
      );

    return Array.isArray(
      parsed
    )
      ? parsed
      : [];
  } catch {
    return [];
  }
}

/**
 * Loose UUID validation.
 */
function isUuid(
  value
) {
  if (
    typeof value !==
    'string'
  ) {
    return false;
  }

  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value
  );
}

/**
 * Cancels a pending checkout order.
 */
export async function CANCEL_PENDING_ORDER(
  orderId
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'orderId',
    sql.UniqueIdentifier,
    orderId
  );

  const result =
    await request.query(`
      DECLARE
        @cancelledStatusId INT;

      DECLARE
        @updatedRows INT;

      SELECT
        @cancelledStatusId =
          Id

      FROM dbo.OrderStatuses

      WHERE
        Code = 'cancelled';

      IF
        @cancelledStatusId IS NULL
      BEGIN
        THROW
          50001,
          'Cancelled order status not found',
          1;
      END;

      UPDATE dbo.Orders

      SET
        OrderStatusId =
          @cancelledStatusId,

        UpdatedAt =
          SYSUTCDATETIME(),

        Notes =
          CONCAT(
            COALESCE(
              Notes,
              ''
            ),

            CASE
              WHEN
                Notes IS NULL
                OR Notes = ''
              THEN ''
              ELSE ' | '
            END,

            'checkout_cancelled'
          )

      WHERE
        Id = @orderId
        AND IsDeleted = 0
        AND OrderStatusId = 1;

      SET
        @updatedRows =
          @@ROWCOUNT;

      IF
        @updatedRows > 0
      BEGIN
        DELETE FROM dbo.EventSeatInventory

        WHERE
          OrderId = @orderId
          AND Status = 'held';
      END;

      SELECT
        @updatedRows
          AS updatedRows;

      SELECT
        o.Id AS orderId,

        o.EventId AS eventId,

        o.OrderStatusId AS orderStatusId,

        os.Code AS statusCode,

        e.Slug AS eventSlug,

        o.UpdatedAt AS updatedAt

      FROM dbo.Orders o

      INNER JOIN dbo.OrderStatuses os
        ON os.Id =
          o.OrderStatusId

      INNER JOIN dbo.Events e
        ON e.Id =
          o.EventId

      WHERE
        o.Id = @orderId
        AND o.IsDeleted = 0;
    `);

  const updatedRows =
    Number(
      result
        .recordsets?.[0]?.[0]
        ?.updatedRows ??
        0
    );

  const current =
    result
      .recordsets?.[1]?.[0] ??
    null;

  if (!current) {
    throw new AppError(
      'Order not found',
      404,
      'ORDER_NOT_FOUND'
    );
  }

  if (
    updatedRows >
    0
  ) {
    return {
      orderId:
        current.orderId,

      eventId:
        current.eventId,

      eventSlug:
        current.eventSlug,

      status:
        'cancelled',

      alreadyCancelled:
        false,
    };
  }

  if (
    current.statusCode ===
    'cancelled'
  ) {
    return {
      orderId:
        current.orderId,

      eventId:
        current.eventId,

      eventSlug:
        current.eventSlug,

      status:
        'cancelled',

      alreadyCancelled:
        true,
    };
  }

  if (
    current.statusCode ===
    'paid'
  ) {
    throw new AppError(
      'Paid order cannot be cancelled',
      409,
      'ORDER_ALREADY_PAID'
    );
  }

  if (
    current.statusCode ===
    'refunded'
  ) {
    throw new AppError(
      'Refunded order cannot be cancelled',
      409,
      'ORDER_REFUNDED'
    );
  }

  throw new AppError(
    'Order cannot be cancelled',
    409,
    'ORDER_CANCELLATION_CONFLICT'
  );
}

/**
 * Returns the current public checkout status.
 */
export async function GET_ORDER_STATUS(
  orderId
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'orderId',
    sql.UniqueIdentifier,
    orderId
  );

  const result =
    await request.query(`
      SELECT TOP (1)
        o.Id AS orderId,
        o.Code AS code,

        os.Code AS status,

        o.EventId AS eventId,
        e.Slug AS eventSlug,

        o.TotalCents AS totalCents,

        o.ExpiresAt AS expiresAt,
        o.PaidAt AS paidAt,
        o.ConfirmedAt AS confirmedAt,

        o.PaymentProvider AS paymentProvider,
        o.PaymentIntentId AS paymentIntentId,

        o.CreatedAt AS createdAt,
        o.UpdatedAt AS updatedAt

      FROM dbo.Orders o

      INNER JOIN dbo.OrderStatuses os
        ON os.Id =
          o.OrderStatusId

      INNER JOIN dbo.Events e
        ON e.Id =
          o.EventId

      WHERE
        o.Id = @orderId
        AND o.IsDeleted = 0;
    `);

  if (
    !result
      .recordset
      .length
  ) {
    throw new AppError(
      'Order not found',
      404,
      'ORDER_NOT_FOUND'
    );
  }

  const order =
    result.recordset[0];

  return {
    orderId:
      order.orderId,

    code:
      order.code,

    status:
      order.status,

    eventId:
      order.eventId,

    eventSlug:
      order.eventSlug,

    totalCents:
      Number(
        order.totalCents ??
          0
      ),

    expiresAt:
      order.expiresAt ??
      null,

    paidAt:
      order.paidAt ??
      null,

    confirmedAt:
      order.confirmedAt ??
      null,

    paymentProvider:
      order.paymentProvider ??
      null,

    paymentIntentId:
      order.paymentIntentId ??
      null,

    createdAt:
      order.createdAt,

    updatedAt:
      order.updatedAt,
  };
}

/**
 * Associates a resolved Customer with an
 * existing pending checkout order.
 */
export async function ATTACH_CUSTOMER_TO_PENDING_ORDER({
  orderId,
  customerId,
}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'orderId',
    sql.UniqueIdentifier,
    orderId
  );

  request.input(
    'customerId',
    sql.UniqueIdentifier,
    customerId
  );

  const result =
    await request.query(`
      DECLARE
        @pendingStatusId INT;

      SELECT
        @pendingStatusId =
          Id

      FROM dbo.OrderStatuses

      WHERE
        Code = 'pending';

      IF
        @pendingStatusId IS NULL
      BEGIN
        THROW
          50002,
          'Pending order status not found',
          1;
      END;

      UPDATE dbo.Orders

      SET
        CustomerId =
          @customerId,

        UpdatedAt =
          SYSUTCDATETIME()

      WHERE
        Id = @orderId

        AND IsDeleted = 0

        AND OrderStatusId =
          @pendingStatusId

        AND CustomerId IS NULL

        AND (
          ExpiresAt IS NULL
          OR ExpiresAt >
            SYSUTCDATETIME()
        );

      DECLARE
        @updatedRows INT =
          @@ROWCOUNT;

      SELECT
        @updatedRows
          AS updatedRows;

      SELECT TOP (1)
        o.Id AS orderId,

        o.CustomerId AS customerId,

        o.OrderStatusId AS orderStatusId,

        os.Code AS statusCode,

        o.ExpiresAt AS expiresAt,

        o.UpdatedAt AS updatedAt,

        e.Id AS eventId,

        e.Slug AS eventSlug

      FROM dbo.Orders o

      INNER JOIN dbo.OrderStatuses os
        ON os.Id =
          o.OrderStatusId

      INNER JOIN dbo.Events e
        ON e.Id =
          o.EventId

      WHERE
        o.Id = @orderId
        AND o.IsDeleted = 0;
    `);

  const updatedRows =
    Number(
      result
        .recordsets?.[0]?.[0]
        ?.updatedRows ??
        0
    );

  const order =
    result
      .recordsets?.[1]?.[0] ??
    null;

  if (!order) {
    throw new AppError(
      'Order not found',
      404,
      'ORDER_NOT_FOUND'
    );
  }

  if (
    updatedRows >
    0
  ) {
    return {
      orderId:
        order.orderId,

      customerId:
        order.customerId,

      eventId:
        order.eventId,

      eventSlug:
        order.eventSlug,

      status:
        order.statusCode,

      alreadyAttached:
        false,
    };
  }

  if (
    order.customerId &&
    String(
      order.customerId
    ).toLowerCase() ===
      String(
        customerId
      ).toLowerCase()
  ) {
    return {
      orderId:
        order.orderId,

      customerId:
        order.customerId,

      eventId:
        order.eventId,

      eventSlug:
        order.eventSlug,

      status:
        order.statusCode,

      alreadyAttached:
        true,
    };
  }

  if (
    order.customerId
  ) {
    throw new AppError(
      'Order already has a customer',
      409,
      'ORDER_CUSTOMER_ALREADY_ATTACHED'
    );
  }

  if (
    order.statusCode ===
      'pending' &&
    order.expiresAt != null &&
    new Date(
      order.expiresAt
    ).getTime() <=
      Date.now()
  ) {
    throw new AppError(
      'Order reservation has expired',
      409,
      'ORDER_EXPIRED'
    );
  }

  if (
    order.statusCode ===
    'cancelled'
  ) {
    throw new AppError(
      'Order has been cancelled',
      409,
      'ORDER_CANCELLED'
    );
  }

  if (
    order.statusCode ===
    'paid'
  ) {
    throw new AppError(
      'Order has already been paid',
      409,
      'ORDER_ALREADY_PAID'
    );
  }

  if (
    order.statusCode ===
    'refunded'
  ) {
    throw new AppError(
      'Order has been refunded',
      409,
      'ORDER_REFUNDED'
    );
  }

  throw new AppError(
    'Customer could not be attached to order',
    409,
    'ORDER_CUSTOMER_ATTACH_CONFLICT'
  );
}

/**
 * Returns the authoritative checkout detail
 * for an already-created order.
 */
export async function GET_CHECKOUT_ORDER_BY_ID(
  orderId
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'orderId',
    sql.UniqueIdentifier,
    orderId
  );

  const result =
    await request.query(`
      SELECT TOP (1)
        o.Id AS orderId,

        o.Code AS code,

        o.CustomerId AS customerId,

        os.Code AS status,

        o.EventId AS eventId,

        e.Slug AS eventSlug,

        e.Name AS eventName,

        o.CurrencyId AS currencyId,

        c.Code AS currencyCode,

        c.Symbol AS currencySymbol,

        o.SubtotalCents AS subtotalCents,

        o.DiscountCents AS discountCents,

        o.FeeCents AS feeCents,

        o.TaxCents AS taxCents,

        o.TotalCents AS totalCents,

        o.ExpiresAt AS expiresAt,

        o.PlacedAt AS placedAt,

        o.CreatedAt AS createdAt,

        o.UpdatedAt AS updatedAt,

        o.PaymentProvider AS paymentProvider,

        o.PaymentIntentId AS paymentIntentId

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
        o.Id =
          @orderId

        AND o.IsDeleted =
          0;

      SELECT
        oi.Id AS orderItemId,

        oi.SectionTypeId AS sectionTypeId,

        oi.SectionId AS sectionId,

        oi.SectionNameSnapshot AS sectionName,

        oi.Quantity AS storedQuantity,

        oi.SeatIdsJson AS seatIdsJson,

        oi.SeatLabels AS seatLabels,

        oi.UnitPriceCents AS unitPriceCents,

        oi.SubtotalCents AS storedSubtotalCents,

        oi.TierId AS tierId,

        oi.TierNameSnapshot AS tierName,

        oi.TierCodeSnapshot AS tierCode

      FROM dbo.OrderItems oi

      WHERE
        oi.OrderId =
          @orderId

      ORDER BY
        oi.CreatedAt ASC;
    `);

  const order =
    result
      .recordsets?.[0]?.[0] ??
    null;

  if (!order) {
    throw new AppError(
      'Order not found',
      404,
      'ORDER_NOT_FOUND'
    );
  }

  const rawItems =
    result
      .recordsets?.[1] ??
    [];

  const items =
    rawItems.map(
      (item) => {
        const seated =
          Number(
            item.sectionTypeId
          ) === 2;

        const seatIds =
          parseJsonList(
            item.seatIdsJson
          );

        const seatLabels =
          parseJsonList(
            item.seatLabels
          );

        const quantity =
          seated
            ? seatIds.length
            : Number(
                item.storedQuantity ??
                  0
              );

        const unitPriceCents =
          Number(
            item.unitPriceCents ??
              0
          );

        const subtotalCents =
          seated
            ? unitPriceCents *
              quantity
            : Number(
                item.storedSubtotalCents ??
                  unitPriceCents *
                    quantity
              );

        return {
          orderItemId:
            item.orderItemId,

          sectionTypeId:
            Number(
              item.sectionTypeId
            ),

          sectionId:
            item.sectionId,

          sectionName:
            item.sectionName,

          quantity,

          seatIds,

          seatLabels,

          unitPriceCents,

          subtotalCents,

          tierId:
            item.tierId ??
            null,

          tierName:
            item.tierName ??
            null,

          tierCode:
            item.tierCode ??
            null,
        };
      }
    );

  return {
    orderId:
      order.orderId,

    code:
      order.code,

    customerId:
      order.customerId ??
      null,

    status:
      order.status,

    eventId:
      order.eventId,

    eventSlug:
      order.eventSlug,

    eventName:
      order.eventName,

    currencyId:
      Number(
        order.currencyId
      ),

    currencyCode:
      order.currencyCode ??
      null,

    currencySymbol:
      order.currencySymbol ??
      null,

    pricing: {
      subtotalCents:
        Number(
          order.subtotalCents ??
            0
        ),

      discountCents:
        Number(
          order.discountCents ??
            0
        ),

      feeCents:
        Number(
          order.feeCents ??
            0
        ),

      taxCents:
        Number(
          order.taxCents ??
            0
        ),

      totalCents:
        Number(
          order.totalCents ??
            0
        ),
    },

    items,

    expiresAt:
      order.expiresAt ??
      null,

    placedAt:
      order.placedAt ??
      null,

    createdAt:
      order.createdAt,

    updatedAt:
      order.updatedAt,

    paymentProvider:
      order.paymentProvider ??
      null,

    paymentIntentId:
      order.paymentIntentId ??
      null,
  };
}