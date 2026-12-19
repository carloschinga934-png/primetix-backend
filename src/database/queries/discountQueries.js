import sql from 'mssql';
import { AppError } from '../../utils/AppError.js';

import { connectDB } from '../../config/db.js';

/**
 * Lists discounts for an event.
 */
export async function LIST_DISCOUNTS({
  eventId,
  discountType = null,
  onlyActive = false,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'discountType',
    sql.NVarChar(20),
    discountType ?? null
  );

  request.input(
    'onlyActive',
    sql.Bit,
    Boolean(onlyActive)
  );

  return request.query(`
    SELECT
      d.Id AS id,
      d.EventId AS eventId,

      e.Slug AS eventSlug,
      e.Name AS eventName,

      d.Concept AS concept,
      d.DiscountType AS discountType,

      d.PercentageRate AS percentageRate,
      d.FixedAmount AS fixedAmount,

      d.BuyQty AS buyQty,
      d.FreeQty AS freeQty,

      d.SectionId AS sectionId,
      l.Name AS sectionName,

      d.MaxAppPerSale AS maxAppPerSale,

      d.StartDate AS startDate,
      d.EndDate AS endDate,

      d.SalesDescription AS salesDescription,

      CAST(
        CASE
          WHEN SYSUTCDATETIME() >= d.StartDate
           AND SYSUTCDATETIME() <= d.EndDate
          THEN 1
          ELSE 0
        END
        AS BIT
      ) AS isActive,

      d.CreatedAt AS createdAt,
      d.UpdatedAt AS updatedAt,
      d.CreatedBy AS createdBy

    FROM dbo.Discounts d

    INNER JOIN dbo.Events e
      ON e.Id = d.EventId

    LEFT JOIN dbo.Localities l
      ON l.Id = d.SectionId
      AND l.IsDeleted = 0

    WHERE
      d.EventId = @eventId
      AND d.IsDeleted = 0

      AND (
        @discountType IS NULL
        OR d.DiscountType = @discountType
      )

      AND (
        @onlyActive = 0
        OR (
          SYSUTCDATETIME() >= d.StartDate
          AND SYSUTCDATETIME() <= d.EndDate
        )
      )

    ORDER BY
      d.CreatedAt DESC,
      d.Id DESC;
  `);
}


/**
 * Returns one discount by ID.
 */
export async function GET_DISCOUNT_BY_ID(
  discountId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'discountId',
    sql.BigInt,
    discountId
  );

  return request.query(`
    SELECT
      d.Id AS id,
      d.EventId AS eventId,

      e.Slug AS eventSlug,
      e.Name AS eventName,

      d.Concept AS concept,
      d.DiscountType AS discountType,

      d.PercentageRate AS percentageRate,
      d.FixedAmount AS fixedAmount,

      d.BuyQty AS buyQty,
      d.FreeQty AS freeQty,

      d.SectionId AS sectionId,
      l.Name AS sectionName,

      d.MaxAppPerSale AS maxAppPerSale,

      d.StartDate AS startDate,
      d.EndDate AS endDate,

      d.SalesDescription AS salesDescription,

      CAST(
        CASE
          WHEN SYSUTCDATETIME() >= d.StartDate
           AND SYSUTCDATETIME() <= d.EndDate
          THEN 1
          ELSE 0
        END
        AS BIT
      ) AS isActive,

      d.CreatedAt AS createdAt,
      d.UpdatedAt AS updatedAt,
      d.CreatedBy AS createdBy

    FROM dbo.Discounts d

    INNER JOIN dbo.Events e
      ON e.Id = d.EventId

    LEFT JOIN dbo.Localities l
      ON l.Id = d.SectionId
      AND l.IsDeleted = 0

    WHERE
      d.Id = @discountId
      AND d.IsDeleted = 0;
  `);
}


/**
 * Returns codes/tokens associated
 * with a discount.
 */
export async function GET_DISCOUNT_CODES(
  discountId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'discountId',
    sql.BigInt,
    discountId
  );

  return request.query(`
    SELECT
      dc.Id AS id,
      dc.Code AS code,
      dc.MaxUses AS maxUses,
      dc.UseCount AS useCount,
      dc.LastUsedAt AS lastUsedAt,
      dc.LastOrderId AS lastOrderId,
      dc.CreatedAt AS createdAt

    FROM dbo.DiscountCodes dc

    WHERE
      dc.DiscountId = @discountId

    ORDER BY
      dc.Id ASC;
  `);
}


/**
 * Returns events for the
 * BackOffice discount selector.
 */
export async function LIST_DISCOUNT_EVENTS({
  status = null,
} = {}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'status',
    sql.NVarChar(50),
    status ?? null
  );

  return request.query(`
    SELECT
      e.Id AS id,
      e.Slug AS slug,
      e.Name AS name,

      es.Code AS statusCode,
      es.Name AS statusName,

      e.StartsAt AS startsAt,
      e.EndsAt AS endsAt

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id = e.EventStatusId

    WHERE
      e.IsDeleted = 0

      AND (
        @status IS NULL
        OR es.Code = @status
      )

    ORDER BY
      e.StartsAt DESC,
      e.Name ASC;
  `);
}


/**
 * Returns the event state required
 * before creating or editing
 * a discount.
 */
export async function GET_DISCOUNT_EVENT_STATE(
  eventId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  return request.query(`
    SELECT
      e.Id AS eventId,
      e.Slug AS eventSlug,
      e.Name AS eventName,
      e.VenueId AS venueId,

      es.Code AS statusCode,
      es.Name AS statusName

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id = e.EventStatusId

    WHERE
      e.Id = @eventId
      AND e.IsDeleted = 0;
  `);
}


/**
 * Verifies that a locality belongs
 * to the venue assigned to the event.
 */
export async function GET_EVENT_LOCALITY(
  eventId,
  sectionId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'sectionId',
    sql.UniqueIdentifier,
    sectionId
  );

  return request.query(`
    SELECT
      l.Id AS id,
      l.VenueId AS venueId,
      l.Name AS name

    FROM dbo.Localities l

    INNER JOIN dbo.Events e
      ON e.VenueId = l.VenueId

    WHERE
      e.Id = @eventId
      AND e.IsDeleted = 0
      AND l.Id = @sectionId
      AND l.IsDeleted = 0;
  `);
}


/**
 * Creates a discount and its codes/tokens
 * in a single transaction.
 */
export async function INSERT_DISCOUNT({
  eventId,
  concept,
  discountType,
  percentageRate = null,
  fixedAmount = null,
  buyQty = null,
  freeQty = null,
  sectionId = null,
  maxAppPerSale = null,
  startDate,
  endDate,
  salesDescription = null,
  createdBy = null,
  codesTokens = [],
}) {
  const pool = await connectDB();

  const transaction =
    new sql.Transaction(pool);

  try {
    await transaction.begin();

    const discountRequest =
      new sql.Request(transaction);

    discountRequest.input(
      'eventId',
      sql.UniqueIdentifier,
      eventId
    );

    discountRequest.input(
      'concept',
      sql.NVarChar(200),
      concept
    );

    discountRequest.input(
      'discountType',
      sql.NVarChar(20),
      discountType
    );

    discountRequest.input(
      'percentageRate',
      sql.Decimal(5, 2),
      percentageRate ?? null
    );

    discountRequest.input(
      'fixedAmount',
      sql.Decimal(18, 2),
      fixedAmount ?? null
    );

    discountRequest.input(
      'buyQty',
      sql.SmallInt,
      buyQty ?? null
    );

    discountRequest.input(
      'freeQty',
      sql.SmallInt,
      freeQty ?? null
    );

    discountRequest.input(
      'sectionId',
      sql.UniqueIdentifier,
      sectionId ?? null
    );

    discountRequest.input(
      'maxAppPerSale',
      sql.SmallInt,
      maxAppPerSale ?? null
    );

    discountRequest.input(
      'startDate',
      sql.DateTime2(0),
      startDate
    );

    discountRequest.input(
      'endDate',
      sql.DateTime2(0),
      endDate
    );

    discountRequest.input(
      'salesDescription',
      sql.NVarChar(400),
      salesDescription ?? null
    );

    discountRequest.input(
      'createdBy',
      sql.UniqueIdentifier,
      createdBy ?? null
    );

    const result =
      await discountRequest.query(`
        INSERT INTO dbo.Discounts (
          EventId,
          Concept,
          DiscountType,
          PercentageRate,
          FixedAmount,
          BuyQty,
          FreeQty,
          SectionId,
          MaxAppPerSale,
          StartDate,
          EndDate,
          SalesDescription,
          CreatedBy
        )
        OUTPUT
          INSERTED.Id AS id
        VALUES (
          @eventId,
          @concept,
          @discountType,
          @percentageRate,
          @fixedAmount,
          @buyQty,
          @freeQty,
          @sectionId,
          @maxAppPerSale,
          @startDate,
          @endDate,
          @salesDescription,
          @createdBy
        );
      `);

    const discountId =
      result.recordset[0].id;

    for (
      const codeValue
      of codesTokens
    ) {
      const codeRequest =
        new sql.Request(transaction);

      codeRequest.input(
        'discountId',
        sql.BigInt,
        discountId
      );

      codeRequest.input(
        'code',
        sql.NVarChar(50),
        codeValue.code
          .trim()
          .toUpperCase()
      );

      codeRequest.input(
        'maxUses',
        sql.Int,
        codeValue.maxUses ?? null
      );

      await codeRequest.query(`
        INSERT INTO dbo.DiscountCodes (
          DiscountId,
          Code,
          MaxUses
        )
        VALUES (
          @discountId,
          @code,
          @maxUses
        );
      `);
    }

    await transaction.commit();

    return {
      id: discountId,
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
 * Updates a discount and synchronizes
 * its codes/tokens in a single transaction.
 *
 * Used codes are preserved for audit.
 */
export async function UPDATE_DISCOUNT({
  discountId,
  eventId,
  concept,
  discountType,
  percentageRate = null,
  fixedAmount = null,
  buyQty = null,
  freeQty = null,
  sectionId = null,
  maxAppPerSale = null,
  startDate,
  endDate,
  salesDescription = null,
  codesTokens = [],
}) {
  const pool = await connectDB();

  const transaction =
    new sql.Transaction(pool);

  try {
    await transaction.begin();

    /*
     * 1. Update discount header.
     */
    const discountRequest =
      new sql.Request(transaction);

    discountRequest.input(
      'discountId',
      sql.BigInt,
      discountId
    );

    discountRequest.input(
      'eventId',
      sql.UniqueIdentifier,
      eventId
    );

    discountRequest.input(
      'concept',
      sql.NVarChar(200),
      concept
    );

    discountRequest.input(
      'discountType',
      sql.NVarChar(20),
      discountType
    );

    discountRequest.input(
      'percentageRate',
      sql.Decimal(5, 2),
      percentageRate ?? null
    );

    discountRequest.input(
      'fixedAmount',
      sql.Decimal(18, 2),
      fixedAmount ?? null
    );

    discountRequest.input(
      'buyQty',
      sql.SmallInt,
      buyQty ?? null
    );

    discountRequest.input(
      'freeQty',
      sql.SmallInt,
      freeQty ?? null
    );

    discountRequest.input(
      'sectionId',
      sql.UniqueIdentifier,
      sectionId ?? null
    );

    discountRequest.input(
      'maxAppPerSale',
      sql.SmallInt,
      maxAppPerSale ?? null
    );

    discountRequest.input(
      'startDate',
      sql.DateTime2(0),
      startDate
    );

    discountRequest.input(
      'endDate',
      sql.DateTime2(0),
      endDate
    );

    discountRequest.input(
      'salesDescription',
      sql.NVarChar(400),
      salesDescription ?? null
    );

    const updateResult =
      await discountRequest.query(`
        UPDATE dbo.Discounts
        SET
          EventId = @eventId,
          Concept = @concept,
          DiscountType = @discountType,
          PercentageRate = @percentageRate,
          FixedAmount = @fixedAmount,
          BuyQty = @buyQty,
          FreeQty = @freeQty,
          SectionId = @sectionId,
          MaxAppPerSale = @maxAppPerSale,
          StartDate = @startDate,
          EndDate = @endDate,
          SalesDescription = @salesDescription,
          UpdatedAt = SYSUTCDATETIME()

        OUTPUT
          INSERTED.Id AS id

        WHERE
          Id = @discountId
          AND IsDeleted = 0;
      `);

    if (
      updateResult.recordset.length === 0
    ) {
      const error = new Error(
        'Discount not found'
      );

      error.status = 404;
      error.code =
        'DISCOUNT_NOT_FOUND';

      throw error;
    }

    /*
     * 2. Read current codes/tokens.
     */
    const currentRequest =
      new sql.Request(transaction);

    currentRequest.input(
      'discountId',
      sql.BigInt,
      discountId
    );

    const currentResult =
      await currentRequest.query(`
        SELECT
          Id AS id,
          Code AS code,
          MaxUses AS maxUses,
          UseCount AS useCount

        FROM dbo.DiscountCodes

        WHERE
          DiscountId = @discountId;
      `);

    const incomingCodes =
      codesTokens.map(
        (item) => ({
          code:
            item.code
              .trim()
              .toUpperCase(),

          maxUses:
            item.maxUses ?? null,
        })
      );

    const incomingCodeSet =
      new Set(
        incomingCodes.map(
          (item) => item.code
        )
      );

    /*
     * 3. Delete unused codes that
     *    are no longer present.
     *
     * Used codes remain for audit.
     */
    for (
      const existing
      of currentResult.recordset
    ) {
      const normalizedExisting =
        existing.code
          .trim()
          .toUpperCase();

      if (
        !incomingCodeSet.has(
          normalizedExisting
        ) &&
        Number(existing.useCount) === 0
      ) {
        const deleteCodeRequest =
          new sql.Request(transaction);

        deleteCodeRequest.input(
          'codeId',
          sql.BigInt,
          existing.id
        );

        await deleteCodeRequest.query(`
          DELETE FROM dbo.DiscountCodes
          WHERE
            Id = @codeId
            AND UseCount = 0;
        `);
      }
    }

    /*
     * 4. Insert or update codes.
     *
     * UseCount is never reset.
     */
    for (
      const incoming
      of incomingCodes
    ) {
      const codeRequest =
        new sql.Request(transaction);

      codeRequest.input(
        'discountId',
        sql.BigInt,
        discountId
      );

      codeRequest.input(
        'code',
        sql.NVarChar(50),
        incoming.code
      );

      codeRequest.input(
        'maxUses',
        sql.Int,
        incoming.maxUses ?? null
      );

      await codeRequest.query(`
        IF EXISTS (
          SELECT 1
          FROM dbo.DiscountCodes
          WHERE
            DiscountId = @discountId
            AND Code = @code
        )
        BEGIN
          UPDATE dbo.DiscountCodes
          SET
            MaxUses = @maxUses
          WHERE
            DiscountId = @discountId
            AND Code = @code;
        END
        ELSE
        BEGIN
          INSERT INTO dbo.DiscountCodes (
            DiscountId,
            Code,
            MaxUses
          )
          VALUES (
            @discountId,
            @code,
            @maxUses
          );
        END;
      `);
    }

    await transaction.commit();

    return {
      id: discountId,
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
 * Soft deletes a discount.
 */
export async function DELETE_DISCOUNT({
  discountId,
  deletedBy = null,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'discountId',
    sql.BigInt,
    discountId
  );

  request.input(
    'deletedBy',
    sql.UniqueIdentifier,
    deletedBy ?? null
  );

  return request.query(`
    UPDATE dbo.Discounts
    SET
      IsDeleted = 1,
      DeletedAt = SYSUTCDATETIME(),
      DeletedBy = @deletedBy,
      UpdatedAt = SYSUTCDATETIME()

    OUTPUT
      INSERTED.Id AS id

    WHERE
      Id = @discountId
      AND IsDeleted = 0;
  `);
}


/**
 * Verifies that a public event exists
 * by slug.
 */
export async function GET_PUBLIC_DISCOUNT_EVENT(
  slug
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'slug',
    sql.NVarChar(100),
    slug
  );

  return request.query(`
    SELECT
      e.Id AS id,
      e.Slug AS slug,
      e.Name AS name

    FROM dbo.Events e

    WHERE
      e.Slug = @slug
      AND e.IsDeleted = 0;
  `);
}


/**
 * Returns active public discounts
 * for an event.
 *
 * Codes and tokens are never exposed.
 */
export async function GET_PUBLIC_EVENT_DISCOUNTS({
  slug,
  discountType = null,
  sectionId = null,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'slug',
    sql.NVarChar(100),
    slug
  );

  request.input(
    'discountType',
    sql.NVarChar(20),
    discountType ?? null
  );

  request.input(
    'sectionId',
    sql.UniqueIdentifier,
    sectionId ?? null
  );

  return request.query(`
    SELECT
      d.Id AS id,

      d.DiscountType AS discountType,
      d.Concept AS concept,

      d.PercentageRate AS percentageRate,
      d.FixedAmount AS fixedAmount,

      d.BuyQty AS buyQty,
      d.FreeQty AS freeQty,

      d.SectionId AS sectionId,
      l.Name AS sectionName,

      d.MaxAppPerSale AS maxAppPerSale,

      d.SalesDescription AS salesDescription,

      d.StartDate AS startDate,
      d.EndDate AS endDate

    FROM dbo.Discounts d

    INNER JOIN dbo.Events e
      ON e.Id = d.EventId

    LEFT JOIN dbo.Localities l
      ON l.Id = d.SectionId
      AND l.IsDeleted = 0

    WHERE
      e.Slug = @slug
      AND e.IsDeleted = 0

      AND d.IsDeleted = 0

      AND SYSUTCDATETIME() >= d.StartDate
      AND SYSUTCDATETIME() <= d.EndDate

      AND (
        @discountType IS NULL
        OR d.DiscountType = @discountType
      )

      AND (
        @sectionId IS NULL
        OR d.SectionId IS NULL
        OR d.SectionId = @sectionId
      )

      AND (
        d.DiscountType NOT IN (
          'code',
          'token'
        )

        OR EXISTS (
          SELECT 1
          FROM dbo.DiscountCodes dc
          WHERE
            dc.DiscountId = d.Id
            AND (
              dc.MaxUses IS NULL
              OR dc.UseCount < dc.MaxUses
            )
        )
      )

    ORDER BY
      d.StartDate ASC,
      d.Id ASC;
  `);
}
/**
 * Returns an available discount code/token
 * for a public event.
 */
export async function GET_PUBLIC_DISCOUNT_CODE({
  eventSlug,
  code,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventSlug',
    sql.NVarChar(100),
    eventSlug
  );

  request.input(
    'code',
    sql.NVarChar(50),
    code.trim().toUpperCase()
  );

  return request.query(`
    SELECT
      d.Id AS discountId,
      d.EventId AS eventId,

      d.Concept AS concept,
      d.DiscountType AS discountType,

      d.PercentageRate AS percentageRate,
      d.FixedAmount AS fixedAmount,

      d.BuyQty AS buyQty,
      d.FreeQty AS freeQty,

      d.SectionId AS sectionId,
      d.MaxAppPerSale AS maxAppPerSale,

      d.StartDate AS startDate,
      d.EndDate AS endDate,

      dc.Id AS discountCodeId,
      dc.Code AS code,
      dc.MaxUses AS maxUses,
      dc.UseCount AS useCount,
      dc.LastUsedAt AS lastUsedAt,
      dc.LastOrderId AS lastOrderId

    FROM dbo.Discounts d

    INNER JOIN dbo.Events e
      ON e.Id = d.EventId

    INNER JOIN dbo.DiscountCodes dc
      ON dc.DiscountId = d.Id

    WHERE
      e.Slug = @eventSlug
      AND e.IsDeleted = 0

      AND d.IsDeleted = 0

      AND d.DiscountType IN (
        'code',
        'token'
      )

      AND UPPER(dc.Code) = @code;
  `);
}

/**
 * Returns the effective backend price
 * for an event/locality combination.
 *
 * Never trust a price sent by the client.
 */
export async function GET_PUBLIC_LOCALITY_PRICE({
  eventId,
  localityId,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    localityId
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

    WHERE
      v.EventId = @eventId
      AND v.LocalityId = @localityId
      AND v.TierIsActive = 1
      AND v.TierIsPublic = 1

    ORDER BY
      v.DisplayOrder ASC;
  `);
}
/**
 * Redeems a discount code/token atomically.
 */
export async function REDEEM_PUBLIC_DISCOUNT({
  orderId,
  code,
  discountAmountCents,
  appliedUnits,
  sectionId = null,
}) {
  const pool = await connectDB();

  const transaction =
    new sql.Transaction(pool);

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    /*
     * 1. Load and lock the order.
     */
    const orderRequest =
      new sql.Request(transaction);

    orderRequest.input(
      'orderId',
      sql.UniqueIdentifier,
      orderId
    );

    const orderResult =
      await orderRequest.query(`
        SELECT
          o.Id AS orderId,
          o.EventId AS eventId,
          o.SubtotalCents AS subtotalCents,
          o.DiscountCents AS discountCents,
          o.FeeCents AS feeCents,
          o.TaxCents AS taxCents,
          o.TotalCents AS totalCents

        FROM dbo.Orders o
          WITH (
            UPDLOCK,
            HOLDLOCK
          )

        WHERE
          o.Id = @orderId
          AND o.IsDeleted = 0;
      `);

    if (
      !orderResult.recordset.length
    ) {
      throw new AppError(
        'Order not found',
        404,
        'ORDER_NOT_FOUND'
      );
    }

    const order =
      orderResult.recordset[0];

    /*
     * 2. Load and lock the code/token.
     */
    const codeRequest =
      new sql.Request(transaction);

    codeRequest.input(
      'eventId',
      sql.UniqueIdentifier,
      order.eventId
    );

    codeRequest.input(
      'code',
      sql.NVarChar(50),
      code
        .trim()
        .toUpperCase()
    );

    const codeResult =
      await codeRequest.query(`
        SELECT
          d.Id AS discountId,
          d.DiscountType AS discountType,
          d.StartDate AS startDate,
          d.EndDate AS endDate,

          dc.Id AS discountCodeId,
          dc.Code AS code,
          dc.MaxUses AS maxUses,
          dc.UseCount AS useCount

        FROM dbo.DiscountCodes dc
          WITH (
            UPDLOCK,
            HOLDLOCK
          )

        INNER JOIN dbo.Discounts d
          ON d.Id = dc.DiscountId

        WHERE
          d.EventId = @eventId
          AND d.IsDeleted = 0
          AND d.DiscountType IN (
            'code',
            'token'
          )
          AND UPPER(dc.Code) = @code;
      `);

    if (
      !codeResult.recordset.length
    ) {
      throw new AppError(
        'Discount code not found',
        404,
        'DISCOUNT_CODE_NOT_FOUND'
      );
    }

    const discount =
      codeResult.recordset[0];

    /*
     * 3. Prevent the same discount/code
     *    from being redeemed twice
     *    on the same order.
     */
    const existingRedemptionRequest =
      new sql.Request(transaction);

    existingRedemptionRequest.input(
      'orderId',
      sql.UniqueIdentifier,
      orderId
    );

    existingRedemptionRequest.input(
      'discountId',
      sql.BigInt,
      discount.discountId
    );

    existingRedemptionRequest.input(
      'discountCodeId',
      sql.BigInt,
      discount.discountCodeId
    );

    const existingRedemptionResult =
      await existingRedemptionRequest.query(`
        SELECT TOP (1)
          Id AS id

        FROM dbo.DiscountRedemptions
          WITH (
            UPDLOCK,
            HOLDLOCK
          )

        WHERE
          OrderId = @orderId
          AND DiscountId = @discountId
          AND DiscountCodeId = @discountCodeId;
      `);

    if (
      existingRedemptionResult
        .recordset.length
    ) {
      throw new AppError(
        'Discount has already been applied to this order',
        409,
        'DISCOUNT_ALREADY_APPLIED'
      );
    }

    /*
     * 4. Revalidate dates inside
     *    the transaction.
     */
    const now =
      new Date();

    if (
      now <
        new Date(
          discount.startDate
        ) ||
      now >
        new Date(
          discount.endDate
        )
    ) {
      throw new AppError(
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
     * Token can only be consumed once.
     */
    if (
      discount.discountType ===
        'token' &&
      useCount >= 1
    ) {
      throw new AppError(
        'Token has already been used',
        410,
        'TOKEN_ALREADY_USED'
      );
    }

    /*
     * Code/token has reached
     * its configured usage limit.
     */
    if (
      maxUses != null &&
      useCount >= maxUses
    ) {
      throw new AppError(
        'Discount code usage limit reached',
        409,
        'DISCOUNT_CODE_LIMIT_REACHED'
      );
    }

    /*
     * 5. Update DiscountCodes.
     */
    const updateCodeRequest =
      new sql.Request(transaction);

    updateCodeRequest.input(
      'discountCodeId',
      sql.BigInt,
      discount.discountCodeId
    );

    updateCodeRequest.input(
      'orderId',
      sql.UniqueIdentifier,
      orderId
    );

    await updateCodeRequest.query(`
      UPDATE dbo.DiscountCodes
      SET
        UseCount = UseCount + 1,
        LastUsedAt =
          SYSUTCDATETIME(),
        LastOrderId = @orderId

      WHERE
        Id = @discountCodeId;
    `);

    /*
     * 6. Apply discount to order.
     */
    const subtotalCents =
      Number(
        order.subtotalCents
      );

    const feeCents =
      Number(
        order.feeCents ?? 0
      );

    const taxCents =
      Number(
        order.taxCents ?? 0
      );

    const safeDiscount =
      Math.min(
        Number(
          discountAmountCents
        ),
        subtotalCents
      );

    const totalCents =
      Math.max(
        subtotalCents -
          safeDiscount +
          feeCents +
          taxCents,
        0
      );

    const updateOrderRequest =
      new sql.Request(transaction);

    updateOrderRequest.input(
      'orderId',
      sql.UniqueIdentifier,
      orderId
    );

    updateOrderRequest.input(
      'discountCents',
      sql.BigInt,
      safeDiscount
    );

    updateOrderRequest.input(
      'totalCents',
      sql.BigInt,
      totalCents
    );

    await updateOrderRequest.query(`
      UPDATE dbo.Orders
      SET
        DiscountCents =
          @discountCents,
        TotalCents =
          @totalCents,
        UpdatedAt =
          SYSUTCDATETIME()

      WHERE
        Id = @orderId;
    `);

    /*
     * 7. Audit redemption.
     */
    const redemptionRequest =
      new sql.Request(transaction);

    redemptionRequest.input(
      'discountId',
      sql.BigInt,
      discount.discountId
    );

    redemptionRequest.input(
      'discountCodeId',
      sql.BigInt,
      discount.discountCodeId
    );

    redemptionRequest.input(
      'orderId',
      sql.UniqueIdentifier,
      orderId
    );

    redemptionRequest.input(
      'sectionId',
      sql.UniqueIdentifier,
      sectionId ?? null
    );

    redemptionRequest.input(
      'appliedUnits',
      sql.SmallInt,
      appliedUnits
    );

    redemptionRequest.input(
      'discountAmount',
      sql.Decimal(18, 2),
      safeDiscount / 100
    );

    const redemptionResult =
      await redemptionRequest.query(`
        INSERT INTO dbo.DiscountRedemptions (
          DiscountId,
          DiscountCodeId,
          OrderId,
          SectionId,
          AppliedUnits,
          DiscountAmount,
          RedeemedAt
        )

        OUTPUT
          INSERTED.Id AS id,
          INSERTED.RedeemedAt
            AS redeemedAt

        VALUES (
          @discountId,
          @discountCodeId,
          @orderId,
          @sectionId,
          @appliedUnits,
          @discountAmount,
          SYSUTCDATETIME()
        );
      `);

    await transaction.commit();

    return {
      redemptionId:
        redemptionResult
          .recordset[0]
          .id,

      redeemedAt:
        redemptionResult
          .recordset[0]
          .redeemedAt,

      discountId:
        discount.discountId,

      discountCodeId:
        discount.discountCodeId,

      code:
        discount.code,

      discountType:
        discount.discountType,

      useCount:
        useCount + 1,

      subtotalCents,

      discountAmountCents:
        safeDiscount,

      totalCents,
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
 * Returns an order required for
 * public discount redemption.
 */
export async function GET_PUBLIC_ORDER_BY_ID(
  orderId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'orderId',
    sql.UniqueIdentifier,
    orderId
  );

  return request.query(`
    SELECT
      o.Id AS orderId,
      o.EventId AS eventId,

      e.Slug AS eventSlug,
      e.Name AS eventName,

      o.OrderStatusId AS orderStatusId,
      o.CurrencyId AS currencyId,

      o.SubtotalCents AS subtotalCents,
      o.DiscountCents AS discountCents,
      o.TotalCents AS totalCents

    FROM dbo.Orders o

    INNER JOIN dbo.Events e
      ON e.Id = o.EventId

    WHERE
      o.Id = @orderId
      AND o.IsDeleted = 0
      AND e.IsDeleted = 0;
  `);
}
