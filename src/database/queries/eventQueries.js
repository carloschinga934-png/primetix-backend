import sql from 'mssql';

import { connectDB } from '../../config/db.js';

/**
 * Inserts a new event.
 */
export async function INSERT_EVENT({
  eventId,
  venueId,
  slug,
  name,
  description,
  startsAt,
  endsAt,
  doorsOpenAt,
  saleStartsAt,
  saleEndsAt,
  eventStatusId,
  currencyId,
  sectionsJson,
  decorationsJson,
  totalCapacity,
  totalSeats,
  capacityOverride,
  venueNameSnapshot,
  createdById,
  promoterId,
  categoryId,
  city,
  addressLine,
  coverImageUrl,
  inCatalog,
  tagline,
  tagsJson,
  minPriceCents,
  maxPriceCents,
  viewersCount,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  request.input(
    'slug',
    sql.NVarChar(200),
    slug
  );

  request.input(
    'name',
    sql.NVarChar(300),
    name
  );

  request.input(
    'description',
    sql.NVarChar(sql.MAX),
    description
  );

  request.input(
    'startsAt',
    sql.DateTimeOffset,
    startsAt
  );

  request.input(
    'endsAt',
    sql.DateTimeOffset,
    endsAt
  );

  request.input(
    'doorsOpenAt',
    sql.DateTimeOffset,
    doorsOpenAt
  );

  request.input(
    'saleStartsAt',
    sql.DateTimeOffset,
    saleStartsAt
  );

  request.input(
    'saleEndsAt',
    sql.DateTimeOffset,
    saleEndsAt
  );

  request.input(
    'eventStatusId',
    sql.Int,
    eventStatusId
  );

  request.input(
    'currencyId',
    sql.Int,
    currencyId
  );

  request.input(
    'sectionsJson',
    sql.NVarChar(sql.MAX),
    sectionsJson
  );

  request.input(
    'decorationsJson',
    sql.NVarChar(sql.MAX),
    decorationsJson
  );

  request.input(
    'totalCapacity',
    sql.Int,
    totalCapacity
  );

  request.input(
    'totalSeats',
    sql.Int,
    totalSeats
  );

  request.input(
    'capacityOverride',
    sql.Int,
    capacityOverride
  );

  request.input(
    'venueNameSnapshot',
    sql.NVarChar(300),
    venueNameSnapshot
  );

  request.input(
    'createdById',
    sql.UniqueIdentifier,
    createdById
  );

  request.input(
    'promoterId',
    sql.UniqueIdentifier,
    promoterId
  );

  request.input(
    'categoryId',
    sql.Int,
    categoryId
  );

  request.input(
    'city',
    sql.NVarChar(255),
    city
  );

  request.input(
    'addressLine',
    sql.NVarChar(500),
    addressLine
  );

  request.input(
    'coverImageUrl',
    sql.NVarChar(sql.MAX),
    coverImageUrl
  );

  request.input(
    'inCatalog',
    sql.Bit,
    inCatalog
  );

  request.input(
    'tagline',
    sql.NVarChar(500),
    tagline
  );

  request.input(
    'tagsJson',
    sql.NVarChar(sql.MAX),
    tagsJson
  );

  request.input(
    'minPriceCents',
    sql.BigInt,
    minPriceCents
  );

  request.input(
    'maxPriceCents',
    sql.BigInt,
    maxPriceCents
  );

  request.input(
    'viewersCount',
    sql.Int,
    viewersCount
  );

  return request.query(`
    INSERT INTO dbo.Events (
      Id,
      VenueId,
      Slug,
      Name,
      Description,
      StartsAt,
      EndsAt,
      DoorsOpenAt,
      SaleStartsAt,
      SaleEndsAt,
      EventStatusId,
      CurrencyId,
      SectionsJson,
      DecorationsJson,
      TotalCapacity,
      TotalSeats,
      CapacityOverride,
      VenueNameSnapshot,
      Version,
      CreatedAt,
      UpdatedAt,
      CreatedById,
      UpdatedById,
      IsDeleted,
      PromoterId,
      CategoryId,
      City,
      AddressLine,
      CoverImageUrl,
      InCatalog,
      Tagline,
      TagsJson,
      MinPriceCents,
      MaxPriceCents,
      ViewersCount
    )
    OUTPUT INSERTED.*
    VALUES (
      @eventId,
      @venueId,
      @slug,
      @name,
      @description,
      @startsAt,
      @endsAt,
      @doorsOpenAt,
      @saleStartsAt,
      @saleEndsAt,
      @eventStatusId,
      @currencyId,
      @sectionsJson,
      @decorationsJson,
      @totalCapacity,
      @totalSeats,
      @capacityOverride,
      @venueNameSnapshot,
      1,
      GETDATE(),
      GETDATE(),
      @createdById,
      @createdById,
      0,
      @promoterId,
      @categoryId,
      @city,
      @addressLine,
      @coverImageUrl,
      @inCatalog,
      @tagline,
      @tagsJson,
      @minPriceCents,
      @maxPriceCents,
      @viewersCount
    );
  `);
}

/**
 * Lists public events.
 */
export async function LIST_PUBLIC_EVENTS({
  offset,
  limit,
  category,
  promoter,
  city,
  fromDate,
  toDate,
  search,
  orderBy,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'offset',
    sql.Int,
    offset
  );

  request.input(
    'limit',
    sql.Int,
    limit
  );

  const filters = [
    'e.IsDeleted = 0',
    'e.InCatalog = 1',
    'e.EventStatusId = 2',
    "es.Code = N'on_sale'",
  ];

  if (category) {
    request.input(
      'category',
      sql.NVarChar(50),
      category
    );

    filters.push(
      'c.Code = @category'
    );
  }

  if (promoter) {
    request.input(
      'promoter',
      sql.NVarChar(100),
      promoter
    );

    filters.push(
      'p.Slug = @promoter'
    );
  }

  if (city) {
    request.input(
      'city',
      sql.NVarChar(255),
      `%${city}%`
    );

    filters.push(
      'e.City LIKE @city'
    );
  }

  if (fromDate) {
    request.input(
      'fromDate',
      sql.DateTime2,
      fromDate
    );

    filters.push(
      'e.StartsAt >= @fromDate'
    );
  }

  if (toDate) {
    request.input(
      'toDate',
      sql.DateTime2,
      toDate
    );

    filters.push(
      'e.StartsAt <= @toDate'
    );
  }

  if (search) {
    request.input(
      'search',
      sql.NVarChar(500),
      `%${search}%`
    );

    filters.push(`
      (
        e.Name LIKE @search
        OR e.Description LIKE @search
      )
    `);
  }

  const whereClause =
    filters.join('\n AND ');

  return request.query(`
    SELECT
      e.Id AS id,
      e.Slug AS slug,
      e.Name AS name,
      e.Tagline AS tagline,
      e.CoverImageUrl AS coverImageUrl,
      e.City AS city,
      e.AddressLine AS addressLine,
      e.StartsAt AS startsAt,
      e.EndsAt AS endsAt,
      e.DoorsOpenAt AS doorsOpenAt,

      es.Id AS statusId,
      es.Code AS statusCode,
      es.Name AS statusName,

      c.Id AS categoryId,
      c.Code AS categoryCode,
      c.Name AS categoryName,
      c.Color AS categoryColor,

      p.Id AS promoterId,
      p.Name AS promoterName,
      p.Slug AS promoterSlug,
      p.LogoUrl AS promoterLogoUrl,

      v.Id AS venueId,
      v.Slug AS venueSlug,
      v.Name AS venueName,

      cur.Id AS currencyId,
      cur.Code AS currencyCode,
      cur.Symbol AS currencySymbol,

      e.MinPriceCents AS minPriceCents,
      e.MaxPriceCents AS maxPriceCents,
      e.ViewersCount AS viewersCount,

      COUNT(*) OVER() AS totalRows

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id = e.EventStatusId

    LEFT JOIN dbo.Categories c
      ON c.Id = e.CategoryId

    LEFT JOIN dbo.Promoters p
      ON p.Id = e.PromoterId
      AND p.IsDeleted = 0

    LEFT JOIN dbo.Venues v
      ON v.Id = e.VenueId
      AND v.IsDeleted = 0

    LEFT JOIN dbo.Currencies cur
      ON cur.Id = e.CurrencyId

    WHERE
      ${whereClause}

    ORDER BY
      ${orderBy}

    OFFSET @offset ROWS
    FETCH NEXT @limit ROWS ONLY;
  `);
}

/**
 * Gets the main event/embed information.
 */
export async function GET_EVENT_EMBED(
  eventSlug
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventSlug',
    sql.NVarChar(100),
    eventSlug
  );

  return request.query(`
    SELECT
      e.Id AS eventId,
      e.Slug AS eventSlug,
      e.Name AS eventName,
      e.Description AS eventDescription,
      e.Tagline AS eventTagline,
      e.CoverImageUrl AS eventCoverImageUrl,
      e.City AS eventCity,
      e.AddressLine AS eventAddressLine,
      e.StartsAt AS eventStartsAt,
      e.EndsAt AS eventEndsAt,
      e.DoorsOpenAt AS eventDoorsOpenAt,
      e.SaleStartsAt AS eventSaleStartsAt,
      e.SaleEndsAt AS eventSaleEndsAt,
      e.TagsJson AS eventTagsJson,

      es.Code AS eventStatusCode,
      es.Name AS eventStatusName,

      v.Id AS venueId,
      v.Slug AS venueSlug,
      v.Name AS venueName,
      v.ViewBoxWidth AS venueViewBoxWidth,
      v.ViewBoxHeight AS venueViewBoxHeight,
      v.BackgroundImage AS venueBackgroundImage,
      v.BackgroundImageMime AS venueBackgroundImageMime,
      v.SnapToGrid AS venueSnapToGrid,
      v.GridSize AS venueGridSize,
      v.DecorationsJson AS venueDecorationsJson,
      v.IsPublished AS venueIsPublished,

      p.Id AS promoterId,
      p.Name AS promoterName,
      p.Slug AS promoterSlug,
      p.LogoUrl AS promoterLogoUrl,

      cur.Id AS currencyId,
      cur.Code AS currencyCode,
      cur.Symbol AS currencySymbol,
      cur.DecimalPlaces AS currencyDecimalPlaces

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id = e.EventStatusId

    INNER JOIN dbo.Venues v
      ON v.Id = e.VenueId
      AND v.IsDeleted = 0

    LEFT JOIN dbo.Promoters p
      ON p.Id = e.PromoterId
      AND p.IsDeleted = 0

    INNER JOIN dbo.Currencies cur
      ON cur.Id = e.CurrencyId
      AND cur.IsActive = 1

    WHERE
      e.Slug = @eventSlug
      AND e.IsDeleted = 0;
  `);
}

/**
 * Gets active venue localities for an event embed.
 */
export async function GET_EVENT_LOCALITIES(
  venueId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  return request.query(`
    SELECT
      l.Id AS localityId,
      l.Name AS localityName,
      l.Description AS localityDescription,
      l.Color AS localityColor,
      l.DefaultPriceCents AS defaultPriceCents,
      l.Capacity AS localityCapacity,
      l.PolygonJson AS polygonJson,
      l.TablesJson AS tablesJson,
      l.Rounded AS localityRounded,
      l.RoundedRadius AS roundedRadius,
      l.FillStyle AS fillStyle,
      l.SortOrder AS localitySortOrder,

      st.Id AS sectionTypeId,
      st.Code AS sectionTypeCode,
      st.Name AS sectionTypeName

    FROM dbo.Localities l

    INNER JOIN dbo.SectionTypes st
      ON st.Id = l.SectionTypeId
      AND st.IsActive = 1

    WHERE
      l.VenueId = @venueId
      AND l.IsDeleted = 0

    ORDER BY
      l.SortOrder ASC,
      l.Name ASC;
  `);
}

/**
 * Gets venue seats for an event embed.
 */
export async function GET_EVENT_SEATS(
  venueId,
  eventId = null
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  return request.query(`
    SELECT
      s.Id AS seatId,
      s.LocalityId AS localityId,
      s.Label AS seatLabel,
      s.PosX AS positionX,
      s.PosY AS positionY,

      CASE
        WHEN
          @eventId IS NULL
        THEN
          s.Status

        WHEN
          LOWER(
            COALESCE(
              s.Status,
              'available'
            )
          ) <> 'available'
        THEN
          s.Status

        WHEN
          commercial.Status = 'sold'
        THEN
          'sold'

        WHEN
          commercial.Status = 'held'
          AND (
            commercial.HeldUntil IS NULL
            OR commercial.HeldUntil >
              SYSUTCDATETIME()
          )
        THEN
          'held'

        ELSE
          'available'
      END AS seatStatus,

      commercial.OrderId AS inventoryOrderId,
      commercial.HeldUntil AS heldUntil,

      s.DisplayOrder AS seatDisplayOrder

    FROM dbo.Seats s

    INNER JOIN dbo.Localities l
      ON l.Id = s.LocalityId
      AND l.IsDeleted = 0

    OUTER APPLY (
      SELECT TOP (1)
        esi.Status,
        esi.OrderId,
        esi.HeldUntil

      FROM dbo.EventSeatInventory esi

      WHERE
        @eventId IS NOT NULL
        AND esi.EventId = @eventId
        AND esi.SeatId = s.Id

        AND (
          esi.Status = 'sold'

          OR (
            esi.Status = 'held'
            AND (
              esi.HeldUntil IS NULL
              OR esi.HeldUntil >
                SYSUTCDATETIME()
            )
          )
        )

      ORDER BY
        CASE
          WHEN esi.Status = 'sold'
            THEN 0
          ELSE 1
        END,
        esi.UpdatedAt DESC
    ) commercial

    WHERE
      l.VenueId = @venueId
      AND s.IsDeleted = 0

    ORDER BY
      s.LocalityId ASC,
      s.DisplayOrder ASC,
      s.Label ASC;
  `);
}

/**
 * Gets active public tiers for an event.
 */
export async function GET_EVENT_TIERS(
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
      t.Id AS tierId,
      t.Code AS tierCode,
      t.Name AS tierName,
      t.Description AS tierDescription,
      t.Tagline AS tierTagline,
      t.PriceCents AS tierPriceCents,
      t.ServiceFeeType AS tierServiceFeeType,
      t.ServiceFeeValue AS tierServiceFeeValue,
      t.TotalQuantity AS tierTotalQuantity,
      t.MaxPerOrder AS tierMaxPerOrder,
      t.DisplayOrder AS tierDisplayOrder,
      t.Color AS tierColor

    FROM dbo.Tiers t

    WHERE
      t.EventId = @eventId
      AND t.IsActive = 1
      AND t.IsPublic = 1

    ORDER BY
      t.DisplayOrder ASC,
      t.Name ASC;
  `);
}

/**
 * Gets tier/locality relationships.
 */
export async function GET_EVENT_TIER_LOCALITIES(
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
      tl.TierId AS tierId,
      tl.LocalityId AS localityId,
      tl.PriceOverrideCents AS priceOverrideCents

    FROM dbo.TierLocalities tl

    INNER JOIN dbo.Tiers t
      ON t.Id = tl.TierId

    WHERE
      t.EventId = @eventId
      AND t.IsActive = 1
      AND t.IsPublic = 1;
  `);
}

/**
 * Gets consumed inventory by tier.
 *
 * Paid orders always consume inventory.
 * Pending orders consume inventory only while their reservation
 * is still active. Expired pending orders automatically release
 * their reserved inventory.
 */
export async function GET_EVENT_INVENTORY(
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
      oi.TierId AS tierId,
      SUM(oi.Quantity) AS consumedQuantity

    FROM dbo.OrderItems oi

    INNER JOIN dbo.Orders o
      ON o.Id = oi.OrderId
      AND o.IsDeleted = 0

    INNER JOIN dbo.OrderStatuses os
      ON os.Id = o.OrderStatusId

    WHERE
      o.EventId = @eventId
      AND oi.TierId IS NOT NULL

      AND (
        os.Code = 'paid'

        OR (
          os.Code = 'pending'
          AND (
            o.ExpiresAt IS NULL
            OR o.ExpiresAt > SYSUTCDATETIME()
          )
        )
      )

    GROUP BY
      oi.TierId;
  `);
}
/**
 * Returns hero events currently available for sale.
 */
export async function LIST_PUBLIC_HERO_EVENTS() {
  const pool = await connectDB();
  const request = pool.request();

  return request.query(`
    SELECT
      e.Slug AS slug,
      e.Name AS name,
      c.Name AS category,
      es.Name AS status,

      her.Url AS imageUrl,
      her.AltText AS imageAlt,

      e.StartsAt AS startsAt,
      e.EndsAt AS endsAt,

      UPPER(v.Name) AS badgeLoc,
      v.Name AS venue,

      e.City AS city,
      e.Description AS description,
      e.Tagline AS tagline,
      e.ViewersCount AS viewersCount,
      e.MinPriceCents AS minPriceCents,

      cur.Symbol AS currencySymbol,
      cur.Code AS currencyCode

    FROM dbo.Events e

    INNER JOIN dbo.EventImages her
      ON e.Id = her.EventId

    INNER JOIN dbo.Venues v
      ON e.VenueId = v.Id

    INNER JOIN dbo.EventStatuses es
      ON e.EventStatusId = es.Id

    INNER JOIN dbo.Categories c
      ON e.CategoryId = c.Id

    INNER JOIN dbo.Currencies cur
      ON e.CurrencyId = cur.Id

    WHERE her.Kind = 'hero'
      AND her.IsActive = 1
      AND e.SaleStartsAt <= SYSUTCDATETIME()
      AND e.SaleEndsAt >= SYSUTCDATETIME()
      AND e.IsDeleted = 0
      AND e.EventStatusId = 2

    ORDER BY e.StartsAt ASC;
  `);
}
/**
 * Returns active cover and gallery images
 * for a public event by slug.
 */
export async function GET_PUBLIC_EVENT_IMAGES(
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
      ei.Url AS url,
      ei.AltText AS altText,
      ei.MimeType AS mimeType,
      ei.Width AS width,
      ei.Height AS height

    FROM dbo.EventImages ei

    INNER JOIN dbo.Events e
      ON ei.EventId = e.Id

    WHERE
      ei.IsActive = 1
      AND ei.Kind IN ('cover', 'gallery')
      AND e.Slug = @slug
      AND e.IsDeleted = 0

    ORDER BY
      CASE
        WHEN ei.Kind = 'cover' THEN 0
        ELSE 1
      END,
      ei.SortOrder ASC;
  `);
}
/**
 * Returns active cover and gallery images
 * for an administrative event by id.
 */
export async function GET_ADMIN_EVENT_IMAGES(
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
      ei.Id AS id,
      ei.Kind AS kind,
      ei.Url AS url,
      ei.AltText AS altText,
      ei.MimeType AS mimeType,
      ei.Width AS width,
      ei.Height AS height,
      ei.SortOrder AS sortOrder

    FROM dbo.EventImages ei

    INNER JOIN dbo.Events e
      ON ei.EventId = e.Id

    WHERE
      ei.EventId = @eventId
      AND ei.IsActive = 1
      AND ei.Kind IN (
        'cover',
        'gallery'
      )
      AND e.IsDeleted = 0

    ORDER BY
      CASE
        WHEN ei.Kind = 'cover'
          THEN 0
        ELSE 1
      END,
      ei.SortOrder ASC;
  `);
}
/**
 * Returns public catalog events.
 *
 * Supports optional filtering by category code.
 * Uses OUTER APPLY to select only one active
 * cover image per event.
 */
export async function LIST_PUBLIC_CATALOG_EVENTS({
  categoryCode = null,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'categoryCode',
    sql.NVarChar(50),
    categoryCode
  );

  return request.query(`
    SELECT
      e.Slug AS slug,
      e.Name AS name,

      c.Name AS category,
      c.Code AS categoryCode,

      es.Name AS status,

      cover.Url AS imageUrl,
      cover.AltText AS imageAlt,

      e.StartsAt AS startsAt,
      e.EndsAt AS endsAt,

      v.Name AS venue,

      e.City AS city,
      e.AddressLine AS address,

      e.Description AS description,
      e.Tagline AS tagline,

      e.ViewersCount AS viewersCount,

      e.MinPriceCents AS minPriceCents,
      e.MaxPriceCents AS maxPriceCents,

      e.TagsJson AS tagsJson,

      cur.Symbol AS currencySymbol,
      cur.Code AS currencyCode

    FROM dbo.Events e

    INNER JOIN dbo.Categories c
      ON e.CategoryId = c.Id

    INNER JOIN dbo.EventStatuses es
      ON e.EventStatusId = es.Id

    INNER JOIN dbo.Venues v
      ON e.VenueId = v.Id

    INNER JOIN dbo.Currencies cur
      ON e.CurrencyId = cur.Id

    OUTER APPLY (
      SELECT TOP (1)
        ei.Url,
        ei.AltText

      FROM dbo.EventImages ei

      WHERE
        ei.EventId = e.Id
        AND ei.Kind = 'cover'
        AND ei.IsActive = 1

      ORDER BY
        ei.SortOrder ASC
    ) cover

    WHERE
      e.IsDeleted = 0

      AND e.InCatalog = 1

      AND e.EventStatusId = 2

      AND e.SaleStartsAt <=
        SYSUTCDATETIME()

      AND e.SaleEndsAt >=
        SYSUTCDATETIME()

      AND (
        @categoryCode IS NULL
        OR c.Code = @categoryCode
      )

    ORDER BY
      e.StartsAt ASC;
  `);
}
/**
 * Returns active public discounts
 * for events in the catalog.
 *
 * Only lightweight info for the
 * frontend card badge: type + dates.
 */
export async function LIST_PUBLIC_CATALOG_DISCOUNTS() {
  const pool = await connectDB();
  const request = pool.request();

  return request.query(`
    SELECT
      e.Slug AS eventSlug,

      d.DiscountType AS discountType,
      d.Concept AS concept,

      d.StartDate AS startDate,
      d.EndDate AS endDate

    FROM dbo.Discounts d

    INNER JOIN dbo.Events e
      ON e.Id = d.EventId

    WHERE
      d.IsDeleted = 0

      AND e.IsDeleted = 0
      AND e.InCatalog = 1
      AND e.EventStatusId = 2
      AND e.SaleStartsAt <=
        SYSUTCDATETIME()
      AND e.SaleEndsAt >=
        SYSUTCDATETIME()

      AND SYSUTCDATETIME() >=
        d.StartDate
      AND SYSUTCDATETIME() <=
        d.EndDate

    ORDER BY
      e.Slug ASC,
      d.StartDate ASC,
      d.Id ASC;
  `);
}
/**
 * Returns base information
 * for a public event by slug.
 */
export async function GET_PUBLIC_EVENT_BY_SLUG(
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
      e.Slug AS slug,
      e.Name AS name,

      c.Name AS category,
      c.Code AS categoryCode,

      es.Name AS status,

      e.StartsAt AS startsAt,
      e.EndsAt AS endsAt,
      e.DoorsOpenAt AS doorsOpenAt,

      UPPER(v.Name) AS badgeLoc,
      v.Name AS venue,
      e.Slug AS seatmapSlug,

      e.City AS city,
      e.AddressLine AS address,

      e.Description AS description,
      e.Tagline AS tagline,
      e.ViewersCount AS viewersCount,
      e.TagsJson AS tagsJson,

      e.MinPriceCents AS minPriceCents,
      e.MaxPriceCents AS maxPriceCents,
      e.InCatalog AS inCatalog,

      cur.Symbol AS currencySymbol,
      cur.Code AS currencyCode,

      cover.Url AS coverImageUrl,
      cover.AltText AS coverImageAlt

    FROM dbo.Events e

    INNER JOIN dbo.Categories c
      ON e.CategoryId = c.Id

    INNER JOIN dbo.EventStatuses es
      ON e.EventStatusId = es.Id

    INNER JOIN dbo.Venues v
      ON e.VenueId = v.Id

    INNER JOIN dbo.Currencies cur
      ON e.CurrencyId = cur.Id

    OUTER APPLY (
      SELECT TOP (1)
        ei.Url,
        ei.AltText

      FROM dbo.EventImages ei

      WHERE
        ei.EventId = e.Id
        AND ei.Kind = 'cover'
        AND ei.IsActive = 1

      ORDER BY
        ei.SortOrder ASC
    ) cover

    WHERE
      e.Slug = @slug
      AND e.IsDeleted = 0;
  `);
}
/**
 * Returns active public tiers
 * for a public event by slug.
 */
export async function GET_PUBLIC_EVENT_TIERS(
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
      t.Code AS id,
      t.Name AS name,
      t.Description AS description,
      t.Tagline AS tagline,
      t.PriceCents AS priceCents,
      t.ServiceFeeType AS serviceFeeType,
      t.ServiceFeeValue AS serviceFeeValue,
      cur.Symbol AS currencySymbol,
      t.TotalQuantity AS totalQuantity,
      t.MaxPerOrder AS maxPerOrder,
      t.DisplayOrder AS displayOrder

    FROM dbo.Tiers t

    INNER JOIN dbo.Events e
      ON t.EventId = e.Id

    INNER JOIN dbo.Currencies cur
      ON t.CurrencyId = cur.Id

    WHERE
      e.Slug = @slug
      AND e.IsDeleted = 0
      AND t.IsActive = 1
      AND t.IsPublic = 1

    ORDER BY
      t.DisplayOrder ASC;
  `);
}
/**
 * Returns active policies
 * for a public event by slug.
 */
export async function GET_PUBLIC_EVENT_POLICIES(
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
      ep.Title AS title,
      ep.Description AS description,
      ep.DisplayOrder AS displayOrder

    FROM dbo.EventPolicies ep

    INNER JOIN dbo.Events e
      ON ep.EventId = e.Id

    WHERE
      e.Slug = @slug
      AND e.IsDeleted = 0
      AND ep.IsActive = 1

    ORDER BY
      ep.DisplayOrder ASC;
  `);
}
/**
 * Returns all non-deleted events
 * for the administrative BackOffice.
 */
/**
 * Returns all non-deleted events
 * for the administrative BackOffice.
 */
export async function LIST_ADMIN_EVENTS() {
  const pool =
    await connectDB();

  const request =
    pool.request();

  return request.query(`
    SELECT
      e.Id AS id,
      e.Slug AS slug,
      e.Name AS name,

      e.VenueId AS venueId,

      COALESCE(
        NULLIF(
          LTRIM(
            RTRIM(
              e.VenueNameSnapshot
            )
          ),
          ''
        ),
        v.Name
      ) AS venueName,

      e.CurrencyId AS currencyId,
      e.EventStatusId AS eventStatusId,

      es.Code AS statusCode,
      es.Name AS statusName,

      e.StartsAt AS startsAt,
      e.EndsAt AS endsAt,

      e.TotalCapacity AS totalCapacity,
      e.TotalSeats AS totalSeats,
      e.CapacityOverride AS capacityOverride,

      CASE
        WHEN
          e.CapacityOverride IS NOT NULL
          AND e.CapacityOverride > 0
        THEN
          e.CapacityOverride

        WHEN
          e.TotalCapacity IS NOT NULL
          AND e.TotalCapacity > 0
        THEN
          e.TotalCapacity

        WHEN
          e.TotalSeats IS NOT NULL
          AND e.TotalSeats > 0
        THEN
          e.TotalSeats

        ELSE
          0
      END AS capacity,

      COALESCE(
        inventory.soldTickets,
        0
      ) AS soldTickets,

      COALESCE(
        cover.Url,
        e.CoverImageUrl
      ) AS coverImageUrl,

      cover.AltText AS coverImageAlt,

      e.CreatedAt AS createdAt,
      e.UpdatedAt AS updatedAt,

      v.IsPublished AS venueIsPublished,

      COALESCE(
        localityCount.total,
        0
      ) AS venueLocalityCount

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id =
        e.EventStatusId

    LEFT JOIN dbo.Venues v
      ON v.Id =
        e.VenueId

    /* =====================================================
     * COVER DEL EVENTO
     * =================================================== */

    OUTER APPLY (
      SELECT TOP (1)
        ei.Url,
        ei.AltText

      FROM dbo.EventImages ei

      WHERE
        ei.EventId = e.Id
        AND ei.Kind = 'cover'
        AND ei.IsActive = 1

      ORDER BY
        ei.SortOrder ASC
    ) cover

    /* =====================================================
     * CANTIDAD DE LOCALIDADES DEL VENUE
     * =================================================== */

    OUTER APPLY (
      SELECT
        COUNT(*) AS total

      FROM dbo.Localities l

      WHERE
        l.VenueId = e.VenueId
        AND l.IsDeleted = 0
    ) localityCount

    /* =====================================================
     * BOLETAS REALMENTE VENDIDAS
     *
     * standing:
     *   utiliza OrderItems.Quantity
     *
     * seated:
     *   Quantity es 0, por lo que contamos los SeatIdsJson
     *
     * Solo se consideran órdenes PAID.
     * =================================================== */

    OUTER APPLY (
      SELECT
        SUM(
          CASE
            WHEN
              oi.SectionTypeId = 2
            THEN
              COALESCE(
                seatInventory.seatCount,
                0
              )

            ELSE
              COALESCE(
                oi.Quantity,
                0
              )
          END
        ) AS soldTickets

      FROM dbo.OrderItems oi

      INNER JOIN dbo.Orders o
        ON o.Id =
          oi.OrderId
        AND o.IsDeleted = 0

      INNER JOIN dbo.OrderStatuses os
        ON os.Id =
          o.OrderStatusId

      OUTER APPLY (
        SELECT
          COUNT(*) AS seatCount

        FROM OPENJSON(
          CASE
            WHEN ISJSON(
              oi.SeatIdsJson
            ) = 1
            THEN
              oi.SeatIdsJson

            ELSE
              '[]'
          END
        )
      ) seatInventory

      WHERE
        o.EventId = e.Id

        AND oi.TierId
          IS NOT NULL

        AND os.Code =
          'paid'
    ) inventory

    WHERE
      e.IsDeleted = 0

    ORDER BY
      e.CreatedAt DESC;
  `);
}

/**
 * Returns a single administrative event by ID,
 * including the raw column set needed for a
 * full-state update.
 */
export async function GET_EVENT_BY_ID(eventId) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  return request.query(`
    SELECT
      e.Id AS id,
      e.VenueId AS venueId,
      e.Slug AS slug,
      e.Name AS name,
      e.Description AS description,
      e.StartsAt AS startsAt,
      e.EndsAt AS endsAt,
      e.DoorsOpenAt AS doorsOpenAt,
      e.SaleStartsAt AS saleStartsAt,
      e.SaleEndsAt AS saleEndsAt,
      e.EventStatusId AS eventStatusId,
      e.CurrencyId AS currencyId,
      e.SectionsJson AS sectionsJson,
      e.DecorationsJson AS decorationsJson,
      e.TotalCapacity AS totalCapacity,
      e.TotalSeats AS totalSeats,
      e.CapacityOverride AS capacityOverride,
      e.VenueNameSnapshot AS venueNameSnapshot,
      e.PromoterId AS promoterId,
      e.CategoryId AS categoryId,
      e.City AS city,
      e.AddressLine AS addressLine,
      e.CoverImageUrl AS coverImageUrl,
      e.InCatalog AS inCatalog,
      e.Tagline AS tagline,
      e.TagsJson AS tagsJson,
      e.MinPriceCents AS minPriceCents,
      e.MaxPriceCents AS maxPriceCents,
      e.ViewersCount AS viewersCount,
      e.Version AS version,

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
 * Locks an event before a full-state update.
 */
export async function GET_EVENT_FOR_UPDATE(
  transaction,
  eventId
) {
  const request = new sql.Request(transaction);

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  return request.query(`
    SELECT
      Id,
      VenueId,
      Version,
      IsDeleted

    FROM dbo.Events WITH (
      UPDLOCK,
      HOLDLOCK
    )

    WHERE
      Id = @eventId
      AND IsDeleted = 0;
  `);
}

/**
 * Replaces the complete event record.
 *
 * Events carry an UPDATE trigger (trg_Events_Update)
 * that bumps Version/UpdatedAt automatically, so this
 * statement only writes the changed columns.
 */
export async function UPDATE_EVENT(
  transaction,
  data
) {
  const request = new sql.Request(transaction);

  request.input('eventId', sql.UniqueIdentifier, data.eventId);
  request.input('venueId', sql.UniqueIdentifier, data.venueId);
  request.input('slug', sql.NVarChar(200), data.slug);
  request.input('name', sql.NVarChar(300), data.name);
  request.input('description', sql.NVarChar(sql.MAX), data.description);
  request.input('startsAt', sql.DateTimeOffset, data.startsAt);
  request.input('endsAt', sql.DateTimeOffset, data.endsAt);
  request.input('doorsOpenAt', sql.DateTimeOffset, data.doorsOpenAt);
  request.input('saleStartsAt', sql.DateTimeOffset, data.saleStartsAt);
  request.input('saleEndsAt', sql.DateTimeOffset, data.saleEndsAt);
  request.input('eventStatusId', sql.Int, data.eventStatusId);
  request.input('currencyId', sql.Int, data.currencyId);
  request.input('sectionsJson', sql.NVarChar(sql.MAX), data.sectionsJson);
  request.input('decorationsJson', sql.NVarChar(sql.MAX), data.decorationsJson);
  request.input('totalCapacity', sql.Int, data.totalCapacity);
  request.input('totalSeats', sql.Int, data.totalSeats);
  request.input('capacityOverride', sql.Int, data.capacityOverride);
  request.input('venueNameSnapshot', sql.NVarChar(300), data.venueNameSnapshot);
  request.input('promoterId', sql.UniqueIdentifier, data.promoterId);
  request.input('categoryId', sql.Int, data.categoryId);
  request.input('city', sql.NVarChar(255), data.city);
  request.input('addressLine', sql.NVarChar(500), data.addressLine);
  request.input('coverImageUrl', sql.NVarChar(sql.MAX), data.coverImageUrl);
  request.input('inCatalog', sql.Bit, data.inCatalog);
  request.input('tagline', sql.NVarChar(500), data.tagline);
  request.input('tagsJson', sql.NVarChar(sql.MAX), data.tagsJson);
  request.input('minPriceCents', sql.BigInt, data.minPriceCents);
  request.input('maxPriceCents', sql.BigInt, data.maxPriceCents);
  request.input('viewersCount', sql.Int, data.viewersCount);
  request.input('updatedById', sql.UniqueIdentifier, data.updatedById);
  request.input('currentVersion', sql.BigInt, data.currentVersion);

  return request.query(`
    UPDATE dbo.Events
    SET
      VenueId = @venueId,
      Slug = @slug,
      Name = @name,
      Description = @description,
      StartsAt = @startsAt,
      EndsAt = @endsAt,
      DoorsOpenAt = @doorsOpenAt,
      SaleStartsAt = @saleStartsAt,
      SaleEndsAt = @saleEndsAt,
      EventStatusId = @eventStatusId,
      CurrencyId = @currencyId,
      SectionsJson = @sectionsJson,
      DecorationsJson = @decorationsJson,
      TotalCapacity = @totalCapacity,
      TotalSeats = @totalSeats,
      CapacityOverride = @capacityOverride,
      VenueNameSnapshot = @venueNameSnapshot,
      PromoterId = @promoterId,
      CategoryId = @categoryId,
      City = @city,
      AddressLine = @addressLine,
      CoverImageUrl = @coverImageUrl,
      InCatalog = @inCatalog,
      Tagline = @tagline,
      TagsJson = @tagsJson,
      MinPriceCents = @minPriceCents,
      MaxPriceCents = @maxPriceCents,
      ViewersCount = @viewersCount,
      UpdatedById = @updatedById

    WHERE
      Id = @eventId
      AND IsDeleted = 0
      AND Version = @currentVersion;

    SELECT
      @@ROWCOUNT AS affectedRows;
  `);
}

/**
 * Locks an event before publication.
 */
export async function GET_EVENT_FOR_PUBLISH(
  transaction,
  eventId
) {
  const request = new sql.Request(transaction);

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  return request.query(`
    SELECT
      Id,
      VenueId,
      EventStatusId,
      IsDeleted

    FROM dbo.Events WITH (
      UPDLOCK,
      HOLDLOCK
    )

    WHERE
      Id = @eventId
      AND IsDeleted = 0;
  `);
}

/**
 * Returns the publish status of a venue.
 */
export async function GET_VENUE_PUBLISH_STATUS(
  transaction,
  venueId
) {
  const request = new sql.Request(transaction);

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  return request.query(`
    SELECT
      Id,
      IsPublished

    FROM dbo.Venues

    WHERE
      Id = @venueId
      AND IsDeleted = 0;
  `);
}

/**
 * Counts active tiers for an event.
 */
export async function COUNT_EVENT_ACTIVE_TIERS(
  transaction,
  eventId
) {
  const request = new sql.Request(transaction);

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  return request.query(`
    SELECT
      COUNT(*) AS tierCount

    FROM dbo.Tiers

    WHERE
      EventId = @eventId
      AND IsActive = 1;
  `);
}

/**
 * Publishes an event by moving it to the
 * "on_sale" EventStatus.
 */
export async function PUBLISH_EVENT(
  transaction,
  {
    eventId,
    publishedById,
  }
) {
  const request = new sql.Request(transaction);

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'publishedById',
    sql.UniqueIdentifier,
    publishedById
  );

  return request.query(`
    UPDATE dbo.Events
    SET
      EventStatusId = (
        SELECT Id
        FROM dbo.EventStatuses
        WHERE Code = 'on_sale'
      ),
      UpdatedById = @publishedById

    WHERE
      Id = @eventId
      AND IsDeleted = 0;

    SELECT
      @@ROWCOUNT AS affectedRows;

    SELECT
      e.EventStatusId AS eventStatusId,
      es.Code AS statusCode,
      es.Name AS statusName

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id = e.EventStatusId

    WHERE
      e.Id = @eventId;
  `);
}

/**
 * Locks an event before creating or
 * modifying its tiers.
 */
export async function GET_EVENT_FOR_TIER(
  transaction,
  eventId
) {
  const request = new sql.Request(transaction);

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  return request.query(`
    SELECT
      Id,
      VenueId,
      IsDeleted

    FROM dbo.Events WITH (
      UPDLOCK,
      HOLDLOCK
    )

    WHERE
      Id = @eventId
      AND IsDeleted = 0;
  `);
}

/**
 * Returns the active locality IDs of a venue,
 * used to validate Tier.localityIds.
 */
export async function GET_VENUE_LOCALITY_IDS(
  transaction,
  venueId
) {
  const request = new sql.Request(transaction);

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  return request.query(`
    SELECT
      Id

    FROM dbo.Localities

    WHERE
      VenueId = @venueId
      AND IsDeleted = 0;
  `);
}

/**
 * Locks a tier before updating or deleting it,
 * scoped to its owning event.
 */
export async function GET_TIER_FOR_UPDATE(
  transaction,
  {
    tierId,
    eventId,
  }
) {
  const request = new sql.Request(transaction);

  request.input(
    'tierId',
    sql.UniqueIdentifier,
    tierId
  );

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  return request.query(`
    SELECT
      Id,
      EventId

    FROM dbo.Tiers WITH (
      UPDLOCK,
      HOLDLOCK
    )

    WHERE
      Id = @tierId
      AND EventId = @eventId;
  `);
}

/**
 * Inserts a new tier.
 */
export async function INSERT_TIER(
  transaction,
  data
) {
  const request = new sql.Request(transaction);

  request.input('tierId', sql.UniqueIdentifier, data.tierId);
  request.input('eventId', sql.UniqueIdentifier, data.eventId);
  request.input('code', sql.NVarChar(50), data.code);
  request.input('name', sql.NVarChar(100), data.name);
  request.input('description', sql.NVarChar(sql.MAX), data.description);
  request.input('tagline', sql.NVarChar(200), data.tagline);
  request.input('priceCents', sql.BigInt, data.priceCents);
  request.input(
    'serviceFeeType',
    sql.NVarChar(20),
    data.serviceFeeType
  );
  request.input(
    'serviceFeeValue',
    sql.Decimal(18, 4),
    data.serviceFeeValue
  );
  request.input('currencyId', sql.Int, data.currencyId);
  request.input('totalQuantity', sql.Int, data.totalQuantity);
  request.input('maxPerOrder', sql.Int, data.maxPerOrder);
  request.input('displayOrder', sql.Int, data.displayOrder);
  request.input('isPublic', sql.Bit, data.isPublic);
  request.input('color', sql.NVarChar(20), data.color);
  request.input('iconSvg', sql.NVarChar(sql.MAX), data.iconSvg);

  return request.query(`
    INSERT INTO dbo.Tiers (
      Id,
      EventId,
      Code,
      Name,
      Description,
      Tagline,
      PriceCents,
      ServiceFeeType,
      ServiceFeeValue,
      CurrencyId,
      TotalQuantity,
      MaxPerOrder,
      DisplayOrder,
      IsActive,
      IsPublic,
      Color,
      IconSvg
    )
    OUTPUT INSERTED.*
    VALUES (
      @tierId,
      @eventId,
      @code,
      @name,
      @description,
      @tagline,
      @priceCents,
      @serviceFeeType,
      @serviceFeeValue,
      @currencyId,
      @totalQuantity,
      @maxPerOrder,
      @displayOrder,
      1,
      @isPublic,
      @color,
      @iconSvg
    );
  `);
}

/**
 * Updates an existing tier.
 *
 * Tiers carry an UPDATE trigger (trg_Tiers_Update)
 * that bumps Version/UpdatedAt automatically.
 */
export async function UPDATE_TIER(
  transaction,
  data
) {
  const request = new sql.Request(transaction);

  request.input('tierId', sql.UniqueIdentifier, data.tierId);
  request.input('eventId', sql.UniqueIdentifier, data.eventId);
  request.input('code', sql.NVarChar(50), data.code);
  request.input('name', sql.NVarChar(100), data.name);
  request.input('description', sql.NVarChar(sql.MAX), data.description);
  request.input('tagline', sql.NVarChar(200), data.tagline);
  request.input('priceCents', sql.BigInt, data.priceCents);
  request.input(
    'serviceFeeType',
    sql.NVarChar(20),
    data.serviceFeeType
  );
  request.input(
    'serviceFeeValue',
    sql.Decimal(18, 4),
    data.serviceFeeValue
  );
  request.input('currencyId', sql.Int, data.currencyId);
  request.input('totalQuantity', sql.Int, data.totalQuantity);
  request.input('maxPerOrder', sql.Int, data.maxPerOrder);
  request.input('displayOrder', sql.Int, data.displayOrder);
  request.input('isPublic', sql.Bit, data.isPublic);
  request.input('color', sql.NVarChar(20), data.color);
  request.input('iconSvg', sql.NVarChar(sql.MAX), data.iconSvg);

  return request.query(`
    UPDATE dbo.Tiers
    SET
      Code = @code,
      Name = @name,
      Description = @description,
      Tagline = @tagline,
      PriceCents = @priceCents,
      ServiceFeeType = @serviceFeeType,
      ServiceFeeValue = @serviceFeeValue,
      CurrencyId = @currencyId,
      TotalQuantity = @totalQuantity,
      MaxPerOrder = @maxPerOrder,
      DisplayOrder = @displayOrder,
      IsPublic = @isPublic,
      Color = @color,
      IconSvg = @iconSvg

    WHERE
      Id = @tierId
      AND EventId = @eventId;

    SELECT
      @@ROWCOUNT AS affectedRows;
  `);
}

/**
 * Deletes all locality links for a tier.
 */
export async function DELETE_TIER_LOCALITIES(
  transaction,
  tierId
) {
  const request = new sql.Request(transaction);

  request.input(
    'tierId',
    sql.UniqueIdentifier,
    tierId
  );

  return request.query(`
    DELETE FROM dbo.TierLocalities
    WHERE TierId = @tierId;
  `);
}

/**
 * Links a tier to a locality.
 */
export async function INSERT_TIER_LOCALITY(
  transaction,
  {
    tierId,
    localityId,
    priceOverrideCents,
  }
) {
  const request = new sql.Request(transaction);

  request.input(
    'tierId',
    sql.UniqueIdentifier,
    tierId
  );

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    localityId
  );

  request.input(
    'priceOverrideCents',
    sql.BigInt,
    priceOverrideCents
  );

  return request.query(`
    INSERT INTO dbo.TierLocalities (
      TierId,
      LocalityId,
      PriceOverrideCents
    )
    VALUES (
      @tierId,
      @localityId,
      @priceOverrideCents
    );
  `);
}

/**
 * Deletes a tier. TierLocalities cascade
 * automatically (FK ON DELETE CASCADE).
 */
export async function DELETE_TIER(
  transaction,
  {
    tierId,
    eventId,
  }
) {
  const request = new sql.Request(transaction);

  request.input(
    'tierId',
    sql.UniqueIdentifier,
    tierId
  );

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  return request.query(`
    DELETE FROM dbo.Tiers
    WHERE
      Id = @tierId
      AND EventId = @eventId;

    SELECT
      @@ROWCOUNT AS affectedRows;
  `);
}

/* =========================================================
 * BACKOFFICE ADMIN QUERIES
 * ======================================================= */

export async function GET_ADMIN_EVENT_IMAGE_BY_ID(
  eventId,
  imageId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'imageId',
    sql.UniqueIdentifier,
    imageId
  );

  return request.query(`
    SELECT
      ei.Id AS id,
      ei.EventId AS eventId,
      ei.Kind AS kind,
      ei.Url AS url,
      ei.AltText AS altText,
      ei.Caption AS caption,
      ei.MimeType AS mimeType,
      ei.Width AS width,
      ei.Height AS height,
      ei.SortOrder AS sortOrder,
      ei.IsActive AS isActive,
      ei.Version AS version,
      ei.CreatedAt AS createdAt,
      ei.UpdatedAt AS updatedAt

    FROM dbo.EventImages ei

    INNER JOIN dbo.Events e
      ON e.Id = ei.EventId

    WHERE
      ei.Id = @imageId
      AND ei.EventId = @eventId
      AND e.IsDeleted = 0;
  `);
}


/**
 * Deactivates any current active cover
 * for an event.
 */
export async function DEACTIVATE_ADMIN_EVENT_COVER(
  eventId,
  excludeImageId = null
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'excludeImageId',
    sql.UniqueIdentifier,
    excludeImageId
  );

  return request.query(`
    UPDATE dbo.EventImages

    SET
      IsActive = 0,
      Version = Version + 1,
      UpdatedAt = SYSUTCDATETIME()

    WHERE
      EventId = @eventId
      AND Kind = 'cover'
      AND IsActive = 1
      AND (
        @excludeImageId IS NULL
        OR Id <> @excludeImageId
      );
  `);
}


/**
 * Inserts a new administrative event image.
 */
export async function INSERT_ADMIN_EVENT_IMAGE({
  imageId,
  eventId,
  kind,
  url,
  altText = null,
  caption = null,
  mimeType = null,
  width = null,
  height = null,
  sortOrder = 0,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'imageId',
    sql.UniqueIdentifier,
    imageId
  );

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'kind',
    sql.NVarChar(20),
    kind
  );

  request.input(
    'url',
    sql.NVarChar(500),
    url
  );

  request.input(
    'altText',
    sql.NVarChar(200),
    altText
  );

  request.input(
    'caption',
    sql.NVarChar(300),
    caption
  );

  request.input(
    'mimeType',
    sql.NVarChar(50),
    mimeType
  );

  request.input(
    'width',
    sql.Int,
    width
  );

  request.input(
    'height',
    sql.Int,
    height
  );

  request.input(
    'sortOrder',
    sql.Int,
    sortOrder
  );

  return request.query(`
    INSERT INTO dbo.EventImages (
      Id,
      EventId,
      Kind,
      Url,
      AltText,
      Caption,
      MimeType,
      Width,
      Height,
      SortOrder,
      IsActive,
      Version,
      CreatedAt,
      UpdatedAt
    )

    OUTPUT
      INSERTED.Id AS id,
      INSERTED.EventId AS eventId,
      INSERTED.Kind AS kind,
      INSERTED.Url AS url,
      INSERTED.AltText AS altText,
      INSERTED.Caption AS caption,
      INSERTED.MimeType AS mimeType,
      INSERTED.Width AS width,
      INSERTED.Height AS height,
      INSERTED.SortOrder AS sortOrder,
      INSERTED.IsActive AS isActive,
      INSERTED.Version AS version,
      INSERTED.CreatedAt AS createdAt,
      INSERTED.UpdatedAt AS updatedAt

    VALUES (
      @imageId,
      @eventId,
      @kind,
      @url,
      @altText,
      @caption,
      @mimeType,
      @width,
      @height,
      @sortOrder,
      1,
      1,
      SYSUTCDATETIME(),
      SYSUTCDATETIME()
    );
  `);
}


/**
 * Updates an administrative event image.
 */
export async function UPDATE_ADMIN_EVENT_IMAGE({
  eventId,
  imageId,
  kind,
  url,
  altText,
  caption,
  mimeType,
  width,
  height,
  sortOrder,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'imageId',
    sql.UniqueIdentifier,
    imageId
  );

  request.input(
    'kind',
    sql.NVarChar(20),
    kind
  );

  request.input(
    'url',
    sql.NVarChar(500),
    url
  );

  request.input(
    'altText',
    sql.NVarChar(200),
    altText
  );

  request.input(
    'caption',
    sql.NVarChar(300),
    caption
  );

  request.input(
    'mimeType',
    sql.NVarChar(50),
    mimeType
  );

  request.input(
    'width',
    sql.Int,
    width
  );

  request.input(
    'height',
    sql.Int,
    height
  );

  request.input(
    'sortOrder',
    sql.Int,
    sortOrder
  );

  return request.query(`
    UPDATE dbo.EventImages

    SET
      Kind = @kind,
      Url = @url,
      AltText = @altText,
      Caption = @caption,
      MimeType = @mimeType,
      Width = @width,
      Height = @height,
      SortOrder = @sortOrder,
      Version = Version + 1,
      UpdatedAt = SYSUTCDATETIME()

    OUTPUT
      INSERTED.Id AS id,
      INSERTED.EventId AS eventId,
      INSERTED.Kind AS kind,
      INSERTED.Url AS url,
      INSERTED.AltText AS altText,
      INSERTED.Caption AS caption,
      INSERTED.MimeType AS mimeType,
      INSERTED.Width AS width,
      INSERTED.Height AS height,
      INSERTED.SortOrder AS sortOrder,
      INSERTED.IsActive AS isActive,
      INSERTED.Version AS version,
      INSERTED.CreatedAt AS createdAt,
      INSERTED.UpdatedAt AS updatedAt

    WHERE
      Id = @imageId
      AND EventId = @eventId
      AND IsActive = 1;
  `);
}


/**
 * Soft deletes an administrative event image.
 *
 * The row is preserved and only IsActive
 * is changed to false.
 */
export async function SOFT_DELETE_ADMIN_EVENT_IMAGE(
  eventId,
  imageId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'imageId',
    sql.UniqueIdentifier,
    imageId
  );

  return request.query(`
    UPDATE dbo.EventImages

    SET
      IsActive = 0,
      Version = Version + 1,
      UpdatedAt = SYSUTCDATETIME()

    OUTPUT
      INSERTED.Id AS id,
      INSERTED.EventId AS eventId,
      INSERTED.Kind AS kind,
      INSERTED.Url AS url,
      INSERTED.AltText AS altText,
      INSERTED.Caption AS caption,
      INSERTED.MimeType AS mimeType,
      INSERTED.Width AS width,
      INSERTED.Height AS height,
      INSERTED.SortOrder AS sortOrder,
      INSERTED.IsActive AS isActive,
      INSERTED.Version AS version,
      INSERTED.CreatedAt AS createdAt,
      INSERTED.UpdatedAt AS updatedAt

    WHERE
      Id = @imageId
      AND EventId = @eventId
      AND IsActive = 1;
  `);
}
/**
 * Returns one locality by venue id
 * and locality id.
 */
export async function GET_ADMIN_LOCALITY_BY_ID(
  venueId,
  localityId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    localityId
  );

  return request.query(`
    SELECT
      l.Id AS id,
      l.VenueId AS venueId,
      l.SectionTypeId AS sectionTypeId,
      l.Name AS name,
      l.Description AS description,
      l.Color AS color,
      l.SortOrder AS sortOrder,
      l.DefaultPriceCents AS defaultPriceCents,
      l.Capacity AS capacity,
      l.PolygonJson AS polygonJson,
      l.Rounded AS rounded,
      l.RoundedRadius AS roundedRadius,
      l.FillStyle AS fillStyle,
      l.Version AS version,
      l.CreatedAt AS createdAt,
      l.UpdatedAt AS updatedAt,
      l.IsDeleted AS isDeleted,
      l.DeletedAt AS deletedAt

    FROM dbo.Localities l

    WHERE
      l.Id = @localityId
      AND l.VenueId = @venueId
      AND l.IsDeleted = 0;
  `);
}


/**
 * Updates an administrative locality.
 */
export async function UPDATE_ADMIN_LOCALITY({
  venueId,
  localityId,
  sectionTypeId,
  name,
  description,
  color,
  sortOrder,
  defaultPriceCents,
  capacity,
  polygonJson,
  rounded,
  roundedRadius,
  fillStyle,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input('venueId', sql.UniqueIdentifier, venueId);
  request.input('localityId', sql.UniqueIdentifier, localityId);
  request.input('sectionTypeId', sql.Int, sectionTypeId);
  request.input('name', sql.NVarChar(200), name);
  request.input('description', sql.NVarChar(500), description);
  request.input('color', sql.NVarChar(20), color);
  request.input('sortOrder', sql.Int, sortOrder);
  request.input('defaultPriceCents', sql.BigInt, defaultPriceCents);
  request.input('capacity', sql.Int, capacity);
  request.input('polygonJson', sql.NVarChar(sql.MAX), polygonJson);
  request.input('rounded', sql.Bit, rounded);
  request.input('roundedRadius', sql.Decimal(18, 2), roundedRadius);
  request.input('fillStyle', sql.NVarChar(20), fillStyle);

  return request.query(`
    SET NOCOUNT ON;

    UPDATE dbo.Localities
    SET
      SectionTypeId = @sectionTypeId,
      Name = @name,
      Description = @description,
      Color = @color,
      SortOrder = @sortOrder,
      DefaultPriceCents = @defaultPriceCents,
      Capacity = @capacity,
      PolygonJson = @polygonJson,
      Rounded = @rounded,
      RoundedRadius = @roundedRadius,
      FillStyle = @fillStyle,
      Version = Version + 1,
      UpdatedAt = SYSUTCDATETIME()
    WHERE
      Id = @localityId
      AND VenueId = @venueId
      AND IsDeleted = 0;

    IF @@ROWCOUNT = 0
    BEGIN
      RETURN;
    END;

    SELECT
      l.Id AS id,
      l.VenueId AS venueId,
      l.SectionTypeId AS sectionTypeId,
      l.Name AS name,
      l.Description AS description,
      l.Color AS color,
      l.SortOrder AS sortOrder,
      l.DefaultPriceCents AS defaultPriceCents,
      l.Capacity AS capacity,
      l.PolygonJson AS polygonJson,
      l.Rounded AS rounded,
      l.RoundedRadius AS roundedRadius,
      l.FillStyle AS fillStyle,
      l.Version AS version,
      l.CreatedAt AS createdAt,
      l.UpdatedAt AS updatedAt
    FROM dbo.Localities l
    WHERE
      l.Id = @localityId
      AND l.VenueId = @venueId;
  `);
}


/**
 * Soft deletes an administrative locality.
 */
export async function SOFT_DELETE_ADMIN_LOCALITY(
  venueId,
  localityId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input('venueId', sql.UniqueIdentifier, venueId);
  request.input('localityId', sql.UniqueIdentifier, localityId);

  return request.query(`
    SET NOCOUNT ON;

    UPDATE dbo.Localities
    SET
      IsDeleted = 1,
      DeletedAt = SYSUTCDATETIME(),
      Version = Version + 1,
      UpdatedAt = SYSUTCDATETIME()
    WHERE
      Id = @localityId
      AND VenueId = @venueId
      AND IsDeleted = 0;

    IF @@ROWCOUNT = 0
    BEGIN
      RETURN;
    END;

    SELECT
      l.Id AS id,
      l.VenueId AS venueId,
      l.IsDeleted AS isDeleted,
      l.DeletedAt AS deletedAt,
      l.Version AS version
    FROM dbo.Localities l
    WHERE
      l.Id = @localityId
      AND l.VenueId = @venueId;
  `);
}
/**
 * Returns one administrative tier
 * by event id and tier id.
 */
export async function GET_ADMIN_TIER_BY_ID(
  eventId,
  tierId
) {
  const pool = await connectDB();
  const request = pool.request();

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
    SELECT
      t.Id AS id,
      t.EventId AS eventId,
      t.Code AS code,
      t.Name AS name,
      t.Description AS description,
      t.Tagline AS tagline,
      t.PriceCents AS priceCents,
      t.ServiceFeeType AS serviceFeeType,
      t.ServiceFeeValue AS serviceFeeValue,
      t.CurrencyId AS currencyId,
      t.TotalQuantity AS totalQuantity,
      t.MaxPerOrder AS maxPerOrder,
      t.DisplayOrder AS displayOrder,
      t.IsActive AS isActive,
      t.IsPublic AS isPublic,
      t.Color AS color,
      t.IconSvg AS iconSvg,
      t.Version AS version,
      t.CreatedAt AS createdAt,
      t.UpdatedAt AS updatedAt

    FROM dbo.Tiers t

    WHERE
      t.Id = @tierId
      AND t.EventId = @eventId
      AND t.IsActive = 1;
  `);
}


/**
 * Updates an administrative tier.
 */
export async function UPDATE_ADMIN_TIER({
  eventId,
  tierId,
  code,
  name,
  description,
  tagline,
  priceCents,
  serviceFeeType,
  serviceFeeValue,
  currencyId,
  totalQuantity,
  maxPerOrder,
  displayOrder,
  isPublic,
  color,
  iconSvg,
}) {
  const pool = await connectDB();
  const request = pool.request();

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

  request.input(
    'code',
    sql.NVarChar(50),
    code
  );

  request.input(
    'name',
    sql.NVarChar(100),
    name
  );

  request.input(
    'description',
    sql.NVarChar(sql.MAX),
    description
  );

  request.input(
    'tagline',
    sql.NVarChar(200),
    tagline
  );

  request.input(
    'priceCents',
    sql.BigInt,
    priceCents
  );

  request.input(
    'serviceFeeType',
    sql.NVarChar(20),
    serviceFeeType
  );

  request.input(
    'serviceFeeValue',
    sql.Decimal(18, 4),
    serviceFeeValue
  );

  request.input(
    'currencyId',
    sql.Int,
    currencyId
  );

  request.input(
    'totalQuantity',
    sql.Int,
    totalQuantity
  );

  request.input(
    'maxPerOrder',
    sql.Int,
    maxPerOrder
  );

  request.input(
    'displayOrder',
    sql.Int,
    displayOrder
  );

  request.input(
    'isPublic',
    sql.Bit,
    isPublic
  );

  request.input(
    'color',
    sql.NVarChar(20),
    color
  );

  request.input(
    'iconSvg',
    sql.NVarChar(sql.MAX),
    iconSvg
  );

  return request.query(`
    SET NOCOUNT ON;

    UPDATE dbo.Tiers
    SET
      Code = @code,
      Name = @name,
      Description = @description,
      Tagline = @tagline,
      PriceCents = @priceCents,
      ServiceFeeType = @serviceFeeType,
      ServiceFeeValue = @serviceFeeValue,
      CurrencyId = @currencyId,
      TotalQuantity = @totalQuantity,
      MaxPerOrder = @maxPerOrder,
      DisplayOrder = @displayOrder,
      IsPublic = @isPublic,
      Color = @color,
      IconSvg = @iconSvg,
      Version = Version + 1,
      UpdatedAt = SYSUTCDATETIME()

    WHERE
      Id = @tierId
      AND EventId = @eventId
      AND IsActive = 1;

    IF @@ROWCOUNT = 0
    BEGIN
      RETURN;
    END;

    SELECT
      t.Id AS id,
      t.EventId AS eventId,
      t.Code AS code,
      t.Name AS name,
      t.Description AS description,
      t.Tagline AS tagline,
      t.PriceCents AS priceCents,
      t.ServiceFeeType AS serviceFeeType,
      t.ServiceFeeValue AS serviceFeeValue,
      t.CurrencyId AS currencyId,
      t.TotalQuantity AS totalQuantity,
      t.MaxPerOrder AS maxPerOrder,
      t.DisplayOrder AS displayOrder,
      t.IsActive AS isActive,
      t.IsPublic AS isPublic,
      t.Color AS color,
      t.IconSvg AS iconSvg,
      t.Version AS version,
      t.CreatedAt AS createdAt,
      t.UpdatedAt AS updatedAt

    FROM dbo.Tiers t

    WHERE
      t.Id = @tierId
      AND t.EventId = @eventId;
  `);
}


/**
 * Soft deletes / deactivates
 * an administrative tier.
 */
/**
 * Soft deletes / deactivates
 * an administrative tier.
 */
export async function SOFT_DELETE_ADMIN_TIER(
  eventId,
  tierId
) {
  const pool = await connectDB();
  const request = pool.request();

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
    SET NOCOUNT ON;

    UPDATE dbo.Tiers
    SET
      IsActive = 0,
      Version = Version + 1,
      UpdatedAt = SYSUTCDATETIME()
    WHERE
      Id = @tierId
      AND EventId = @eventId
      AND IsActive = 1;

    IF @@ROWCOUNT = 0
    BEGIN
      RETURN;
    END;

    SELECT
      t.Id AS id,
      t.EventId AS eventId,
      t.IsActive AS isActive,
      t.Version AS version,
      t.UpdatedAt AS updatedAt
    FROM dbo.Tiers t
    WHERE
      t.Id = @tierId
      AND t.EventId = @eventId;
  `);
}
/**
 * Creates a new locality for a venue.
 */
export async function INSERT_ADMIN_LOCALITY({
  localityId,
  venueId,
  sectionTypeId,
  name,
  description,
  color,
  sortOrder,
  defaultPriceCents,
  capacity,
  polygonJson,
  rounded,
  roundedRadius,
  fillStyle,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    localityId
  );

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  request.input(
    'sectionTypeId',
    sql.Int,
    sectionTypeId
  );

  request.input(
    'name',
    sql.NVarChar(200),
    name
  );

  request.input(
    'description',
    sql.NVarChar(500),
    description
  );

  request.input(
    'color',
    sql.NVarChar(20),
    color
  );

  request.input(
    'sortOrder',
    sql.Int,
    sortOrder
  );

  request.input(
    'defaultPriceCents',
    sql.BigInt,
    defaultPriceCents
  );

  request.input(
    'capacity',
    sql.Int,
    capacity
  );

  request.input(
    'polygonJson',
    sql.NVarChar(sql.MAX),
    polygonJson
  );

  request.input(
    'rounded',
    sql.Bit,
    rounded
  );

  request.input(
    'roundedRadius',
    sql.Decimal(18, 2),
    roundedRadius
  );

  request.input(
    'fillStyle',
    sql.NVarChar(20),
    fillStyle
  );

  return request.query(`
    SET NOCOUNT ON;

    INSERT INTO dbo.Localities (
      Id,
      VenueId,
      SectionTypeId,
      Name,
      Description,
      Color,
      SortOrder,
      DefaultPriceCents,
      Capacity,
      PolygonJson,
      Rounded,
      RoundedRadius,
      FillStyle,
      Version,
      CreatedAt,
      UpdatedAt,
      IsDeleted,
      DeletedAt
    )
    VALUES (
      @localityId,
      @venueId,
      @sectionTypeId,
      @name,
      @description,
      @color,
      @sortOrder,
      @defaultPriceCents,
      @capacity,
      @polygonJson,
      @rounded,
      @roundedRadius,
      @fillStyle,
      1,
      SYSUTCDATETIME(),
      SYSUTCDATETIME(),
      0,
      NULL
    );

    SELECT
      l.Id AS id,
      l.VenueId AS venueId,
      l.SectionTypeId AS sectionTypeId,
      l.Name AS name,
      l.Description AS description,
      l.Color AS color,
      l.SortOrder AS sortOrder,
      l.DefaultPriceCents AS defaultPriceCents,
      l.Capacity AS capacity,
      l.PolygonJson AS polygonJson,
      l.Rounded AS rounded,
      l.RoundedRadius AS roundedRadius,
      l.FillStyle AS fillStyle,
      l.Version AS version,
      l.CreatedAt AS createdAt,
      l.UpdatedAt AS updatedAt
    FROM dbo.Localities l
    WHERE l.Id = @localityId;
  `);
}


/**
 * Creates a new tier for an event.
 */
export async function INSERT_ADMIN_TIER({
  tierId,
  eventId,
  code,
  name,
  description,
  tagline,
  priceCents,
  serviceFeeType,
  serviceFeeValue,
  currencyId,
  totalQuantity,
  maxPerOrder,
  displayOrder,
  isPublic,
  color,
  iconSvg,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'tierId',
    sql.UniqueIdentifier,
    tierId
  );

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'code',
    sql.NVarChar(50),
    code
  );

  request.input(
    'name',
    sql.NVarChar(100),
    name
  );

  request.input(
    'description',
    sql.NVarChar(sql.MAX),
    description
  );

  request.input(
    'tagline',
    sql.NVarChar(200),
    tagline
  );

  request.input(
    'priceCents',
    sql.BigInt,
    priceCents
  );

  request.input(
    'serviceFeeType',
    sql.NVarChar(20),
    serviceFeeType
  );

  request.input(
    'serviceFeeValue',
    sql.Decimal(18, 4),
    serviceFeeValue
  );

  request.input(
    'currencyId',
    sql.Int,
    currencyId
  );

  request.input(
    'totalQuantity',
    sql.Int,
    totalQuantity
  );

  request.input(
    'maxPerOrder',
    sql.Int,
    maxPerOrder
  );

  request.input(
    'displayOrder',
    sql.Int,
    displayOrder
  );

  request.input(
    'isPublic',
    sql.Bit,
    isPublic
  );

  request.input(
    'color',
    sql.NVarChar(20),
    color
  );

  request.input(
    'iconSvg',
    sql.NVarChar(sql.MAX),
    iconSvg
  );

  return request.query(`
    SET NOCOUNT ON;

    INSERT INTO dbo.Tiers (
      Id,
      EventId,
      Code,
      Name,
      Description,
      Tagline,
      PriceCents,
      ServiceFeeType,
      ServiceFeeValue,
      CurrencyId,
      TotalQuantity,
      MaxPerOrder,
      DisplayOrder,
      IsActive,
      IsPublic,
      Color,
      IconSvg,
      Version,
      CreatedAt,
      UpdatedAt
    )
    VALUES (
      @tierId,
      @eventId,
      @code,
      @name,
      @description,
      @tagline,
      @priceCents,
      @serviceFeeType,
      @serviceFeeValue,
      @currencyId,
      @totalQuantity,
      @maxPerOrder,
      @displayOrder,
      1,
      @isPublic,
      @color,
      @iconSvg,
      1,
      SYSUTCDATETIME(),
      SYSUTCDATETIME()
    );

    SELECT
      t.Id AS id,
      t.EventId AS eventId,
      t.Code AS code,
      t.Name AS name,
      t.Description AS description,
      t.Tagline AS tagline,
      t.PriceCents AS priceCents,
      t.ServiceFeeType AS serviceFeeType,
      t.ServiceFeeValue AS serviceFeeValue,
      t.CurrencyId AS currencyId,
      t.TotalQuantity AS totalQuantity,
      t.MaxPerOrder AS maxPerOrder,
      t.DisplayOrder AS displayOrder,
      t.IsActive AS isActive,
      t.IsPublic AS isPublic,
      t.Color AS color,
      t.IconSvg AS iconSvg,
      t.Version AS version,
      t.CreatedAt AS createdAt,
      t.UpdatedAt AS updatedAt

    FROM dbo.Tiers t

    WHERE
      t.Id = @tierId;
  `);
}
/**
 * Replaces all locality associations
 * for an administrative tier.
 */
export async function REPLACE_ADMIN_TIER_LOCALITIES(
  tierId,
  localities
) {
  const pool = await connectDB();

  const transaction =
    new sql.Transaction(pool);

  await transaction.begin();

  try {
    /*
     * Remove current associations.
     */
    const deleteRequest =
      new sql.Request(
        transaction
      );

    deleteRequest.input(
      'tierId',
      sql.UniqueIdentifier,
      tierId
    );

    await deleteRequest.query(`
      DELETE FROM dbo.TierLocalities
      WHERE TierId = @tierId;
    `);

    /*
     * Insert new associations.
     */
    for (
      const relation of localities
    ) {
      const insertRequest =
        new sql.Request(
          transaction
        );

      insertRequest.input(
        'tierId',
        sql.UniqueIdentifier,
        tierId
      );

      insertRequest.input(
        'localityId',
        sql.UniqueIdentifier,
        relation.localityId
      );

      insertRequest.input(
        'priceOverrideCents',
        sql.BigInt,
        relation.priceOverrideCents ??
          null
      );

      await insertRequest.query(`
        INSERT INTO dbo.TierLocalities (
          TierId,
          LocalityId,
          PriceOverrideCents
        )
        VALUES (
          @tierId,
          @localityId,
          @priceOverrideCents
        );
      `);
    }

    await transaction.commit();

    const resultRequest =
      pool.request();

    resultRequest.input(
      'tierId',
      sql.UniqueIdentifier,
      tierId
    );

    return resultRequest.query(`
      SELECT
        tl.TierId AS tierId,
        tl.LocalityId AS localityId,
        tl.PriceOverrideCents
          AS priceOverrideCents
      FROM dbo.TierLocalities tl
      WHERE tl.TierId = @tierId
      ORDER BY tl.LocalityId;
    `);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
/**
 * Returns active currencies
 * for administrative forms.
 */
export async function LIST_ADMIN_CURRENCIES() {
  const pool = await connectDB();

  return pool.request().query(`
    SELECT
      c.Id AS id,
      c.Code AS code,
      c.Symbol AS symbol,
      c.Name AS name,
      c.DecimalPlaces AS decimalPlaces,
      c.SortOrder AS sortOrder
    FROM dbo.Currencies c
    WHERE c.IsActive = 1
    ORDER BY
      c.SortOrder ASC,
      c.Id ASC;
  `);
}
/* =========================================================
 * ADMIN PROMOTERS
 * ======================================================= */

export const GET_ADMIN_PROMOTERS = `
  SELECT
    p.Id AS id,
    p.Name AS name,
    p.Slug AS slug,
    p.LegalName AS legalName,
    p.CheckoutCode AS checkoutCode,
    p.IsVerified AS isVerified
  FROM dbo.Promoters p
  WHERE p.IsDeleted = 0
  ORDER BY
    p.Name ASC;
`;

/* =========================================================
  * BACKOFFICE ADMIN EVENT DETAIL / UPDATE
  * ======================================================= */

export async function GET_ADMIN_EVENT_BY_ID(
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
      e.Id AS id,
      e.VenueId AS venueId,
      e.Slug AS slug,
      e.Name AS name,
      e.Description AS description,

      e.StartsAt AS startsAt,
      e.EndsAt AS endsAt,
      e.DoorsOpenAt AS doorsOpenAt,
      e.SaleStartsAt AS saleStartsAt,
      e.SaleEndsAt AS saleEndsAt,

      e.EventStatusId AS eventStatusId,
      es.Code AS statusCode,
      es.Name AS statusName,

      e.CurrencyId AS currencyId,
      cur.Code AS currencyCode,
      cur.Symbol AS currencySymbol,
      cur.Name AS currencyName,

      e.SectionsJson AS sectionsJson,
      e.DecorationsJson AS decorationsJson,

      e.TotalCapacity AS totalCapacity,
      e.TotalSeats AS totalSeats,
      e.CapacityOverride AS capacityOverride,

      e.VenueNameSnapshot AS venueNameSnapshot,

      v.Name AS venueName,
      v.Slug AS venueSlug,

      e.PromoterId AS promoterId,
      p.Name AS promoterName,
      p.Slug AS promoterSlug,

      e.CategoryId AS categoryId,
      c.Code AS categoryCode,
      c.Name AS categoryName,

      e.City AS city,
      e.AddressLine AS addressLine,

      COALESCE(
        cover.Url,
        e.CoverImageUrl
      ) AS coverImageUrl,

      e.InCatalog AS inCatalog,
      e.Tagline AS tagline,
      e.TagsJson AS tagsJson,

      e.MinPriceCents AS minPriceCents,
      e.MaxPriceCents AS maxPriceCents,
      e.ViewersCount AS viewersCount,

      e.Version AS version,
      e.CreatedAt AS createdAt,
      e.UpdatedAt AS updatedAt

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id = e.EventStatusId

    LEFT JOIN dbo.Venues v
      ON v.Id = e.VenueId
      AND v.IsDeleted = 0

    LEFT JOIN dbo.Promoters p
      ON p.Id = e.PromoterId
      AND p.IsDeleted = 0

    LEFT JOIN dbo.Categories c
      ON c.Id = e.CategoryId

    LEFT JOIN dbo.Currencies cur
      ON cur.Id = e.CurrencyId

    OUTER APPLY (
      SELECT TOP (1)
        ei.Url

      FROM dbo.EventImages ei

      WHERE
        ei.EventId = e.Id
        AND ei.Kind = 'cover'
        AND ei.IsActive = 1

      ORDER BY
        ei.SortOrder ASC
    ) cover

    WHERE
      e.Id = @eventId
      AND e.IsDeleted = 0;
  `);
}

export async function UPDATE_ADMIN_EVENT({
  eventId,

  venueId,
  slug,
  name,
  description,

  startsAt,
  endsAt,
  doorsOpenAt,
  saleStartsAt,
  saleEndsAt,

  eventStatusId,
  currencyId,

  sectionsJson,
  decorationsJson,

  totalCapacity,
  totalSeats,
  capacityOverride,

  venueNameSnapshot,
  promoterId,
  categoryId,

  city,
  addressLine,
  coverImageUrl,

  inCatalog,
  tagline,
  tagsJson,

  minPriceCents,
  maxPriceCents,
  viewersCount,

  updatedById,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'eventId',
    sql.UniqueIdentifier,
    eventId
  );

  /*
   * undefined means:
   * "this property was not sent".
   *
   * null is different:
   * "set this nullable property to NULL".
   */

  const fields = [];
  const addField = (
    propertyName,
    columnName,
    sqlType,
    value
  ) => {
    if (value === undefined) {
      return;
    }

    request.input(
      propertyName,
      sqlType,
      value
    );

    fields.push(
      `${columnName} = @${propertyName}`
    );
  };

  addField(
    'venueId',
    'VenueId',
    sql.UniqueIdentifier,
    venueId
  );

  addField(
    'slug',
    'Slug',
    sql.NVarChar(200),
    slug
  );

  addField(
    'name',
    'Name',
    sql.NVarChar(300),
    name
  );

  addField(
    'description',
    'Description',
    sql.NVarChar(sql.MAX),
    description
  );

  addField(
    'startsAt',
    'StartsAt',
    sql.DateTimeOffset,
    startsAt
  );

  addField(
    'endsAt',
    'EndsAt',
    sql.DateTimeOffset,
    endsAt
  );

  addField(
    'doorsOpenAt',
    'DoorsOpenAt',
    sql.DateTimeOffset,
    doorsOpenAt
  );

  addField(
    'saleStartsAt',
    'SaleStartsAt',
    sql.DateTimeOffset,
    saleStartsAt
  );

  addField(
    'saleEndsAt',
    'SaleEndsAt',
    sql.DateTimeOffset,
    saleEndsAt
  );

  addField(
    'eventStatusId',
    'EventStatusId',
    sql.Int,
    eventStatusId
  );

  addField(
    'currencyId',
    'CurrencyId',
    sql.Int,
    currencyId
  );

  addField(
    'sectionsJson',
    'SectionsJson',
    sql.NVarChar(sql.MAX),
    sectionsJson
  );

  addField(
    'decorationsJson',
    'DecorationsJson',
    sql.NVarChar(sql.MAX),
    decorationsJson
  );

  addField(
    'totalCapacity',
    'TotalCapacity',
    sql.Int,
    totalCapacity
  );

  addField(
    'totalSeats',
    'TotalSeats',
    sql.Int,
    totalSeats
  );

  addField(
    'capacityOverride',
    'CapacityOverride',
    sql.Int,
    capacityOverride
  );

  addField(
    'venueNameSnapshot',
    'VenueNameSnapshot',
    sql.NVarChar(300),
    venueNameSnapshot
  );

  addField(
    'promoterId',
    'PromoterId',
    sql.UniqueIdentifier,
    promoterId
  );

  addField(
    'categoryId',
    'CategoryId',
    sql.Int,
    categoryId
  );

  addField(
    'city',
    'City',
    sql.NVarChar(255),
    city
  );

  addField(
    'addressLine',
    'AddressLine',
    sql.NVarChar(500),
    addressLine
  );

  addField(
    'coverImageUrl',
    'CoverImageUrl',
    sql.NVarChar(sql.MAX),
    coverImageUrl
  );

  addField(
    'inCatalog',
    'InCatalog',
    sql.Bit,
    inCatalog
  );

  addField(
    'tagline',
    'Tagline',
    sql.NVarChar(500),
    tagline
  );

  addField(
    'tagsJson',
    'TagsJson',
    sql.NVarChar(sql.MAX),
    tagsJson
  );

  addField(
    'minPriceCents',
    'MinPriceCents',
    sql.BigInt,
    minPriceCents
  );

  addField(
    'maxPriceCents',
    'MaxPriceCents',
    sql.BigInt,
    maxPriceCents
  );

  addField(
    'viewersCount',
    'ViewersCount',
    sql.Int,
    viewersCount
  );

  /*
   * updatedById is obtained from the authenticated
   * user, not from req.body.
   */
  if (updatedById) {
    request.input(
      'updatedById',
      sql.UniqueIdentifier,
      updatedById
    );

    fields.push(
      'UpdatedById = @updatedById'
    );
  }

  /*
   * Always update audit information.
   */
  fields.push(
    'Version = Version + 1'
  );

  fields.push(
    'UpdatedAt = SYSUTCDATETIME()'
  );

  const setClause =
    fields.join(',\n      ');

  return request.query(`
    SET NOCOUNT ON;

    UPDATE dbo.Events

    SET
      ${setClause}

    WHERE
      Id = @eventId
      AND IsDeleted = 0;

    IF @@ROWCOUNT = 0
    BEGIN
      RETURN;
    END;

    SELECT
      e.Id AS id,
      e.VenueId AS venueId,
      e.Slug AS slug,
      e.Name AS name,
      e.Description AS description,

      e.StartsAt AS startsAt,
      e.EndsAt AS endsAt,
      e.DoorsOpenAt AS doorsOpenAt,
      e.SaleStartsAt AS saleStartsAt,
      e.SaleEndsAt AS saleEndsAt,

      e.EventStatusId AS eventStatusId,
      e.CurrencyId AS currencyId,

      e.SectionsJson AS sectionsJson,
      e.DecorationsJson AS decorationsJson,

      e.TotalCapacity AS totalCapacity,
      e.TotalSeats AS totalSeats,
      e.CapacityOverride AS capacityOverride,

      e.VenueNameSnapshot AS venueNameSnapshot,

      e.PromoterId AS promoterId,
      e.CategoryId AS categoryId,

      e.City AS city,
      e.AddressLine AS addressLine,
      e.CoverImageUrl AS coverImageUrl,

      e.InCatalog AS inCatalog,
      e.Tagline AS tagline,
      e.TagsJson AS tagsJson,

      e.MinPriceCents AS minPriceCents,
      e.MaxPriceCents AS maxPriceCents,
      e.ViewersCount AS viewersCount,

      e.Version AS version,
      e.CreatedAt AS createdAt,
      e.UpdatedAt AS updatedAt

    FROM dbo.Events e

    WHERE
      e.Id = @eventId
      AND e.IsDeleted = 0;
  `);
}
