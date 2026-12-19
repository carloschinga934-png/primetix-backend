import sql from 'mssql';

import { connectDB } from '../../config/db.js';

/**
 * Finds an active currency by code.
 */
export async function GET_ACTIVE_CURRENCY_BY_CODE(
  transaction,
  currencyCode
) {
  const request = new sql.Request(transaction);

  request.input(
    'currencyCode',
    sql.NVarChar(3),
    currencyCode
  );

  return request.query(`
    SELECT TOP 1
      Id,
      Code,
      Symbol
    FROM dbo.Currencies
    WHERE
      Code = @currencyCode
      AND IsActive = 1;
  `);
}

/**
 * Checks whether a venue slug already exists.
 */
export async function GET_VENUE_BY_SLUG_FOR_CREATE(
  transaction,
  candidateSlug
) {
  const request = new sql.Request(transaction);

  request.input(
    'candidateSlug',
    sql.NVarChar(100),
    candidateSlug
  );

  return request.query(`
    SELECT TOP 1
      Id
    FROM dbo.Venues WITH (
      UPDLOCK,
      HOLDLOCK
    )
    WHERE Slug = @candidateSlug;
  `);
}

/**
 * Checks whether a venue slug exists,
 * excluding the current venue.
 */
export async function GET_VENUE_BY_SLUG_FOR_UPDATE(
  transaction,
  {
    candidateSlug,
    venueId,
  }
) {
  const request = new sql.Request(transaction);

  request.input(
    'candidateSlug',
    sql.NVarChar(100),
    candidateSlug
  );

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  return request.query(`
    SELECT TOP 1
      Id
    FROM dbo.Venues WITH (
      UPDLOCK,
      HOLDLOCK
    )
    WHERE
      Slug = @candidateSlug
      AND Id <> @venueId;
  `);
}

/**
 * Inserts a new venue.
 */
export async function INSERT_VENUE(
  transaction,
  {
    venueId,
    slug,
    name,
    description,
    city,
    department,
    municipality,
    addressLine,
    countryCode,
    viewBoxWidth,
    viewBoxHeight,
    backgroundImage,
    backgroundImageMime,
    snapToGrid,
    gridSize,
    currencyId,
    createdById,
  }
) {
  const request = new sql.Request(transaction);

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  request.input(
    'slug',
    sql.NVarChar(100),
    slug
  );

  request.input(
    'name',
    sql.NVarChar(200),
    name
  );

  request.input(
    'description',
    sql.NVarChar(sql.MAX),
    description
  );

  request.input(
    'city',
    sql.NVarChar(120),
    city
  );

  request.input(
    'department',
    sql.NVarChar(120),
    department
  );

  request.input(
    'municipality',
    sql.NVarChar(120),
    municipality
  );

  request.input(
    'addressLine',
    sql.NVarChar(255),
    addressLine
  );

  request.input(
    'countryCode',
    sql.NVarChar(3),
    countryCode
  );

  request.input(
    'viewBoxWidth',
    sql.Decimal(10, 4),
    viewBoxWidth
  );

  request.input(
    'viewBoxHeight',
    sql.Decimal(10, 4),
    viewBoxHeight
  );

  request.input(
    'backgroundImage',
    sql.NVarChar(sql.MAX),
    backgroundImage
  );

  request.input(
    'backgroundImageMime',
    sql.NVarChar(100),
    backgroundImageMime
  );

  request.input(
    'snapToGrid',
    sql.Bit,
    snapToGrid
  );

  request.input(
    'gridSize',
    sql.Decimal(10, 4),
    gridSize
  );

  request.input(
    'currencyId',
    sql.Int,
    currencyId
  );

  request.input(
    'createdById',
    sql.UniqueIdentifier,
    createdById
  );

  return request.query(`
    INSERT INTO dbo.Venues (
      Id,
      Slug,
      Name,
      Description,
      City,
      Department,
      Municipality,
      AddressLine,
      CountryCode,
      ViewBoxWidth,
      ViewBoxHeight,
      BackgroundImage,
      BackgroundImageMime,
      SnapToGrid,
      GridSize,
      CurrencyId,
      SectionsJson,
      DecorationsJson,
      IsPublished,
      PublishedAt,
      PublishedById,
      Version,
      CreatedAt,
      UpdatedAt,
      CreatedById,
      UpdatedById,
      IsDeleted,
      DeletedAt,
      DeletedById
    )
    VALUES (
      @venueId,
      @slug,
      @name,
      @description,
      @city,
      @department,
      @municipality,
      @addressLine,
      @countryCode,
      @viewBoxWidth,
      @viewBoxHeight,
      @backgroundImage,
      @backgroundImageMime,
      @snapToGrid,
      @gridSize,
      @currencyId,
      N'[]',
      N'[]',
      0,
      NULL,
      NULL,
      1,
      SYSUTCDATETIME(),
      SYSUTCDATETIME(),
      @createdById,
      @createdById,
      0,
      NULL,
      NULL
    );
  `);
}

/**
 * Returns the main venue record by ID.
 */
export async function GET_VENUE_BY_ID(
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
      v.Id,
      v.Slug,
      v.Name,
      v.Description,
      v.City,
      v.Department,
      v.Municipality,
      v.AddressLine,
      v.CountryCode,
      v.ViewBoxWidth,
      v.ViewBoxHeight,
      v.BackgroundImage,
      v.BackgroundImageMime,
      v.SnapToGrid,
      v.GridSize,
      v.DecorationsJson,
      v.IsPublished,
      v.PublishedAt,
      v.CreatedAt,
      v.UpdatedAt,
      v.Version,

      c.Id AS CurrencyId,
      c.Code AS CurrencyCode,
      c.Symbol AS CurrencySymbol

    FROM dbo.Venues v

    INNER JOIN dbo.Currencies c
      ON c.Id = v.CurrencyId

    WHERE
      v.Id = @venueId
      AND v.IsDeleted = 0;
  `);
}

/**
 * Returns venue localities.
 */
export async function GET_VENUE_LOCALITIES(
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
      l.SortOrder AS localitySortOrder,
      l.DefaultPriceCents AS defaultPriceCents,
      l.Capacity AS localityCapacity,
      l.PolygonJson AS polygonJson,

      l.TablesJson AS tablesJson,
      l.Rounded AS localityRounded,
      l.RoundedRadius AS roundedRadius,
      l.FillStyle AS fillStyle,
      l.Version AS localityVersion,

      st.Code AS sectionTypeCode

    FROM dbo.Localities l

    INNER JOIN dbo.SectionTypes st
      ON st.Id = l.SectionTypeId

    WHERE
      l.VenueId = @venueId
      AND l.IsDeleted = 0

    ORDER BY
      l.SortOrder ASC,
      l.Name ASC;
  `);
}

/**
 * Returns active seats belonging to a venue.
 */
export async function GET_VENUE_SEATS(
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
      s.Id AS seatId,
      s.LocalityId AS localityId,
      s.Label AS seatLabel,
      s.PosX AS posX,
      s.PosY AS posY,
      s.RowLabel AS rowLabel,
      s.ColLabel AS colLabel,
      s.DisplayOrder AS displayOrder,
      s.Status AS seatStatus,
      s.Notes AS seatNotes,
      s.Version AS seatVersion

    FROM dbo.Seats s

    INNER JOIN dbo.Localities l
      ON l.Id = s.LocalityId
      AND l.IsDeleted = 0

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
 * Locks and returns a venue for update.
 */
export async function GET_VENUE_FOR_UPDATE(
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
      Name,
      Slug,
      Version,
      IsDeleted

    FROM dbo.Venues WITH (
      UPDLOCK,
      HOLDLOCK
    )

    WHERE
      Id = @venueId
      AND IsDeleted = 0;
  `);
}

/**
 * Updates the main venue record.
 */
export async function UPDATE_VENUE(
  transaction,
  data
) {
  const request = new sql.Request(transaction);

  request.input('venueId', sql.UniqueIdentifier, data.venueId);
  request.input('name', sql.NVarChar(200), data.name);
  request.input('slug', sql.NVarChar(100), data.slug);
  request.input('description', sql.NVarChar(sql.MAX), data.description);
  request.input('city', sql.NVarChar(120), data.city);
  request.input('department', sql.NVarChar(120), data.department);
  request.input('municipality', sql.NVarChar(120), data.municipality);
  request.input('addressLine', sql.NVarChar(255), data.addressLine);
  request.input('countryCode', sql.NVarChar(3), data.countryCode);
  request.input('viewBoxWidth', sql.Decimal(10, 4), data.viewBoxWidth);
  request.input('viewBoxHeight', sql.Decimal(10, 4), data.viewBoxHeight);
  request.input('backgroundImage', sql.NVarChar(sql.MAX), data.backgroundImage);
  request.input('backgroundImageMime', sql.NVarChar(50), data.backgroundImageMime);
  request.input('snapToGrid', sql.Bit, data.snapToGrid);
  request.input('gridSize', sql.Decimal(10, 4), data.gridSize);
  request.input('currencyId', sql.Int, data.currencyId);
  request.input('sectionsJson', sql.NVarChar(sql.MAX), data.sectionsJson);
  request.input('decorationsJson', sql.NVarChar(sql.MAX), data.decorationsJson);
  request.input('updatedById', sql.UniqueIdentifier, data.updatedById);
  request.input('currentVersion', sql.BigInt, data.currentVersion);

  return request.query(`
    UPDATE dbo.Venues
    SET
      Name = @name,
      Slug = @slug,
      Description = @description,
      City = @city,
      Department = @department,
      Municipality = @municipality,
      AddressLine = @addressLine,
      CountryCode = @countryCode,
      ViewBoxWidth = @viewBoxWidth,
      ViewBoxHeight = @viewBoxHeight,
      BackgroundImage = @backgroundImage,
      BackgroundImageMime = @backgroundImageMime,
      SnapToGrid = @snapToGrid,
      GridSize = @gridSize,
      CurrencyId = @currencyId,
      SectionsJson = @sectionsJson,
      DecorationsJson = @decorationsJson,
      UpdatedAt = SYSUTCDATETIME(),
      UpdatedById = @updatedById,
      Version = Version + 1

    WHERE
      Id = @venueId
      AND IsDeleted = 0
      AND Version = @currentVersion;

    SELECT
      @@ROWCOUNT AS affectedRows;
  `);
}

/**
 * Locks a venue before deleting it.
 */
export async function GET_VENUE_FOR_DELETE(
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
      Name,
      IsDeleted

    FROM dbo.Venues WITH (
      UPDLOCK,
      HOLDLOCK
    )

    WHERE
      Id = @venueId
      AND IsDeleted = 0;
  `);
}

/**
 * Checks whether a venue has an active on-sale event.
 */
export async function GET_ACTIVE_EVENT_FOR_VENUE(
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
    SELECT TOP 1
      e.Id,
      e.Name,
      es.Code AS statusCode

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id = e.EventStatusId

    WHERE
      e.VenueId = @venueId
      AND e.IsDeleted = 0
      AND es.Code = 'on_sale';
  `);
}

/**
 * Soft-deletes a venue.
 */
export async function SOFT_DELETE_VENUE(
  transaction,
  {
    venueId,
    deletedById,
  }
) {
  const request = new sql.Request(transaction);

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  request.input(
    'deletedById',
    sql.UniqueIdentifier,
    deletedById
  );

  return request.query(`
    UPDATE dbo.Venues
    SET
      IsDeleted = 1,
      DeletedAt = SYSUTCDATETIME(),
      DeletedById = @deletedById,
      UpdatedAt = SYSUTCDATETIME(),
      UpdatedById = @deletedById,
      Version = Version + 1

    WHERE
      Id = @venueId
      AND IsDeleted = 0;

    SELECT
      @@ROWCOUNT AS affectedRows;
  `);
}

/**
 * Locks a venue before publication.
 */
export async function GET_VENUE_FOR_PUBLISH(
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
      IsPublished,
      PublishedAt,
      IsDeleted

    FROM dbo.Venues WITH (
      UPDLOCK,
      HOLDLOCK
    )

    WHERE
      Id = @venueId
      AND IsDeleted = 0;
  `);
}

/**
 * Counts active localities for a venue.
 */
export async function COUNT_VENUE_LOCALITIES(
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
      COUNT(*) AS localityCount

    FROM dbo.Localities

    WHERE
      VenueId = @venueId
      AND IsDeleted = 0;
  `);
}

/**
 * Publishes a venue.
 */
export async function PUBLISH_VENUE(
  transaction,
  {
    venueId,
    publishedById,
  }
) {
  const request = new sql.Request(transaction);

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  request.input(
    'publishedById',
    sql.UniqueIdentifier,
    publishedById
  );

  return request.query(`
    UPDATE dbo.Venues
    SET
      IsPublished = 1,
      PublishedAt = SYSUTCDATETIME(),
      PublishedById = @publishedById,
      UpdatedAt = SYSUTCDATETIME(),
      UpdatedById = @publishedById,
      Version = Version + 1

    WHERE
      Id = @venueId
      AND IsDeleted = 0;

    SELECT
      @@ROWCOUNT AS affectedRows;

    SELECT
      IsPublished,
      PublishedAt
    FROM dbo.Venues
    WHERE Id = @venueId;
  `);
}

/**
 * Gets a venue before unpublishing.
 */
export async function GET_VENUE_FOR_UNPUBLISH(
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
 * Unpublishes a venue.
 */
export async function UNPUBLISH_VENUE(
  transaction,
  {
    venueId,
    adminId,
  }
) {
  const request = new sql.Request(transaction);

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  request.input(
    'adminId',
    sql.UniqueIdentifier,
    adminId
  );

  return request.query(`
    UPDATE dbo.Venues
    SET
      IsPublished = 0,
      UpdatedAt = SYSUTCDATETIME(),
      UpdatedById = @adminId,
      Version = Version + 1
    WHERE
      Id = @venueId
      AND IsDeleted = 0;

    SELECT
      IsPublished
    FROM dbo.Venues
    WHERE Id = @venueId;
  `);
}
/**
 * Returns the paginated venue list.
 */
export async function LIST_VENUES({
  offset,
  limit,
  whereClause,
  orderBy,
  params = {},
}) {
  const pool = await connectDB();

  const request = pool.request();

  for (const [key, value] of Object.entries(params)) {
    if (key === 'published') {
      request.input(
        key,
        sql.Bit,
        value
      );
      continue;
    }

    request.input(
      key,
      sql.NVarChar,
      value
    );
  }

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

  return request.query(`
    SELECT
      v.Id,
      v.Slug,
      v.Name,
      v.Description,
      v.City,
      v.Department,
      v.Municipality,
      v.AddressLine,
      v.CountryCode,
      v.IsPublished,
      v.PublishedAt,
      v.CreatedAt,
      v.UpdatedAt,
      v.Version

    FROM dbo.Venues v

    ${whereClause}

    ORDER BY ${orderBy}

    OFFSET @offset ROWS
    FETCH NEXT @limit ROWS ONLY;

    SELECT
      COUNT(*) AS total

    FROM dbo.Venues v

    ${whereClause};
  `);
}
/**
 * Locks and returns all seats associated
 * with a locality belonging to a venue.
 */
export async function GET_EXISTING_SEATS_BY_LOCALITY(
  transaction,
  {
    venueId,
    localityId,
  }
) {
  const request =
    new sql.Request(transaction);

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
      s.Id,
      s.LocalityId,
      s.Label,
      s.Version,
      s.IsDeleted

    FROM dbo.Seats s WITH (
      UPDLOCK,
      HOLDLOCK
    )

    INNER JOIN dbo.Localities l
      ON l.Id = s.LocalityId

    WHERE
      s.LocalityId = @localityId
      AND l.VenueId = @venueId;
  `);
}

/**
 * Soft-deletes a seat.
 */
export async function SOFT_DELETE_SEAT(
  transaction,
  {
    seatId,
    localityId,
  }
) {
  const request =
    new sql.Request(transaction);

  request.input(
    'seatId',
    sql.UniqueIdentifier,
    seatId
  );

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    localityId
  );

  return request.query(`
    UPDATE dbo.Seats
    SET
      IsDeleted = 1,
      DeletedAt = SYSUTCDATETIME(),
      UpdatedAt = SYSUTCDATETIME(),
      Version = Version + 1

    WHERE
      Id = @seatId
      AND LocalityId = @localityId
      AND IsDeleted = 0;
  `);
}

/**
 * Updates an existing seat and restores it
 * when it was previously soft-deleted.
 */
export async function UPDATE_SEAT(
  transaction,
  data
) {
  const request =
    new sql.Request(transaction);

  request.input(
    'seatId',
    sql.UniqueIdentifier,
    data.seatId
  );

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    data.localityId
  );

  request.input(
    'label',
    sql.NVarChar(50),
    data.label
  );

  request.input(
    'posX',
    sql.Decimal(10, 4),
    data.posX
  );

  request.input(
    'posY',
    sql.Decimal(10, 4),
    data.posY
  );

  request.input(
    'rowLabel',
    sql.NVarChar(20),
    data.rowLabel
  );

  request.input(
    'colLabel',
    sql.NVarChar(20),
    data.colLabel
  );

  request.input(
    'displayOrder',
    sql.Int,
    data.displayOrder
  );

  request.input(
    'status',
    sql.NVarChar(20),
    data.status
  );

  request.input(
    'notes',
    sql.NVarChar(500),
    data.notes
  );

  return request.query(`
    UPDATE dbo.Seats
    SET
      Label = @label,
      PosX = @posX,
      PosY = @posY,
      RowLabel = @rowLabel,
      ColLabel = @colLabel,
      DisplayOrder = @displayOrder,
      Status = @status,
      Notes = @notes,
      UpdatedAt = SYSUTCDATETIME(),
      Version = Version + 1,
      IsDeleted = 0,
      DeletedAt = NULL

    WHERE
      Id = @seatId
      AND LocalityId = @localityId;
  `);
}

/**
 * Checks whether a seat ID already belongs
 * to another locality.
 */
export async function GET_SEAT_OWNERSHIP(
  transaction,
  seatId
) {
  const request =
    new sql.Request(transaction);

  request.input(
    'seatId',
    sql.UniqueIdentifier,
    seatId
  );

  return request.query(`
    SELECT TOP 1
      s.Id,
      s.LocalityId,
      l.VenueId

    FROM dbo.Seats s WITH (
      UPDLOCK,
      HOLDLOCK
    )

    INNER JOIN dbo.Localities l
      ON l.Id = s.LocalityId

    WHERE
      s.Id = @seatId;
  `);
}

/**
 * Inserts a new seat.
 */
export async function INSERT_SEAT(
  transaction,
  data
) {
  const request =
    new sql.Request(transaction);

  request.input(
    'seatId',
    sql.UniqueIdentifier,
    data.seatId
  );

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    data.localityId
  );

  request.input(
    'label',
    sql.NVarChar(50),
    data.label
  );

  request.input(
    'posX',
    sql.Decimal(10, 4),
    data.posX
  );

  request.input(
    'posY',
    sql.Decimal(10, 4),
    data.posY
  );

  request.input(
    'rowLabel',
    sql.NVarChar(20),
    data.rowLabel
  );

  request.input(
    'colLabel',
    sql.NVarChar(20),
    data.colLabel
  );

  request.input(
    'displayOrder',
    sql.Int,
    data.displayOrder
  );

  request.input(
    'status',
    sql.NVarChar(20),
    data.status
  );

  request.input(
    'notes',
    sql.NVarChar(500),
    data.notes
  );

  return request.query(`
    INSERT INTO dbo.Seats (
      Id,
      LocalityId,
      Label,
      PosX,
      PosY,
      RowLabel,
      ColLabel,
      DisplayOrder,
      Status,
      HeldUntil,
      HeldByOrderId,
      Notes,
      Version,
      CreatedAt,
      UpdatedAt,
      IsDeleted,
      DeletedAt
    )
    VALUES (
      @seatId,
      @localityId,
      @label,
      @posX,
      @posY,
      @rowLabel,
      @colLabel,
      @displayOrder,
      @status,
      NULL,
      NULL,
      @notes,
      1,
      SYSUTCDATETIME(),
      SYSUTCDATETIME(),
      0,
      NULL
    );
  `);
}
/**
 * Locks and returns all localities
 * currently associated with a venue.
 */
export async function GET_EXISTING_LOCALITIES(
  transaction,
  venueId
) {
  const request =
    new sql.Request(transaction);

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  return request.query(`
    SELECT
      Id,
      VenueId,
      SectionTypeId,
      Name,
      Version,
      IsDeleted

    FROM dbo.Localities WITH (
      UPDLOCK,
      HOLDLOCK
    )

    WHERE VenueId = @venueId;
  `);
}

/**
 * Soft-deletes all active seats
 * belonging to a locality.
 */
export async function SOFT_DELETE_LOCALITY_SEATS(
  transaction,
  localityId
) {
  const request =
    new sql.Request(transaction);

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    localityId
  );

  return request.query(`
    UPDATE dbo.Seats
    SET
      IsDeleted = 1,
      DeletedAt = SYSUTCDATETIME(),
      UpdatedAt = SYSUTCDATETIME(),
      Version = Version + 1

    WHERE
      LocalityId = @localityId
      AND IsDeleted = 0;
  `);
}

/**
 * Soft-deletes a locality.
 */
export async function SOFT_DELETE_LOCALITY(
  transaction,
  {
    localityId,
    venueId,
  }
) {
  const request =
    new sql.Request(transaction);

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

  return request.query(`
    UPDATE dbo.Localities
    SET
      IsDeleted = 1,
      DeletedAt = SYSUTCDATETIME(),
      UpdatedAt = SYSUTCDATETIME(),
      Version = Version + 1

    WHERE
      Id = @localityId
      AND VenueId = @venueId
      AND IsDeleted = 0;
  `);
}

/**
 * Updates an existing locality and restores
 * it when it was previously soft-deleted.
 */
export async function UPDATE_LOCALITY(
  transaction,
  data
) {
  const request =
    new sql.Request(transaction);

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    data.localityId
  );

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    data.venueId
  );

  request.input(
    'sectionTypeId',
    sql.Int,
    data.sectionTypeId
  );

  request.input(
    'name',
    sql.NVarChar(200),
    data.name
  );

  request.input(
    'description',
    sql.NVarChar(500),
    data.description
  );

  request.input(
    'color',
    sql.NVarChar(20),
    data.color
  );

  request.input(
    'sortOrder',
    sql.Int,
    data.sortOrder
  );

  request.input(
    'defaultPriceCents',
    sql.BigInt,
    data.defaultPriceCents
  );

  request.input(
    'capacity',
    sql.Int,
    data.capacity
  );

  request.input(
    'polygonJson',
    sql.NVarChar(sql.MAX),
    data.polygonJson
  );


  request.input(

    'tablesJson',

    sql.NVarChar(sql.MAX),

    data.tablesJson

  );

  request.input(
    'rounded',
    sql.Bit,
    data.rounded
  );

  request.input(
    'roundedRadius',
    sql.Decimal(10, 4),
    data.roundedRadius
  );

  request.input(
    'fillStyle',
    sql.NVarChar(20),
    data.fillStyle
  );

  return request.query(`
    UPDATE dbo.Localities
    SET
      SectionTypeId = @sectionTypeId,
      Name = @name,
      Description = @description,
      Color = @color,
      SortOrder = @sortOrder,
      DefaultPriceCents =
        @defaultPriceCents,
      Capacity = @capacity,
      PolygonJson = @polygonJson,
      TablesJson = @tablesJson,
      Rounded = @rounded,
      RoundedRadius = @roundedRadius,
      FillStyle = @fillStyle,
      UpdatedAt = SYSUTCDATETIME(),
      Version = Version + 1,
      IsDeleted = 0,
      DeletedAt = NULL

    WHERE
      Id = @localityId
      AND VenueId = @venueId;
  `);
}

/**
 * Checks whether a locality ID already
 * belongs to another venue.
 */
export async function GET_LOCALITY_OWNERSHIP(
  transaction,
  localityId
) {
  const request =
    new sql.Request(transaction);

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    localityId
  );

  return request.query(`
    SELECT TOP 1
      Id,
      VenueId

    FROM dbo.Localities WITH (
      UPDLOCK,
      HOLDLOCK
    )

    WHERE Id = @localityId;
  `);
}

/**
 * Inserts a new locality.
 */
export async function INSERT_LOCALITY(
  transaction,
  data
) {
  const request =
    new sql.Request(transaction);

  request.input(
    'localityId',
    sql.UniqueIdentifier,
    data.localityId
  );

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    data.venueId
  );

  request.input(
    'sectionTypeId',
    sql.Int,
    data.sectionTypeId
  );

  request.input(
    'name',
    sql.NVarChar(200),
    data.name
  );

  request.input(
    'description',
    sql.NVarChar(500),
    data.description
  );

  request.input(
    'color',
    sql.NVarChar(20),
    data.color
  );

  request.input(
    'sortOrder',
    sql.Int,
    data.sortOrder
  );

  request.input(
    'defaultPriceCents',
    sql.BigInt,
    data.defaultPriceCents
  );

  request.input(
    'capacity',
    sql.Int,
    data.capacity
  );

  request.input(
    'polygonJson',
    sql.NVarChar(sql.MAX),
    data.polygonJson
  );


  request.input(

    'tablesJson',

    sql.NVarChar(sql.MAX),

    data.tablesJson

  );

  request.input(
    'rounded',
    sql.Bit,
    data.rounded
  );

  request.input(
    'roundedRadius',
    sql.Decimal(10, 4),
    data.roundedRadius
  );

  request.input(
    'fillStyle',
    sql.NVarChar(20),
    data.fillStyle
  );

  return request.query(`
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

      TablesJson,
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

      @tablesJson,
      @rounded,
      @roundedRadius,
      @fillStyle,
      1,
      SYSUTCDATETIME(),
      SYSUTCDATETIME(),
      0,
      NULL
    );
  `);
}
/**
 * Returns all active section types.
 */
export async function GET_ACTIVE_SECTION_TYPES(
  transaction
) {
  const request =
    new sql.Request(transaction);

  return request.query(`
    SELECT
      Id,
      Code
    FROM dbo.SectionTypes
    WHERE IsActive = 1;
  `);
}

/**
 * Returns active decoration kinds matching
 * the provided codes.
 */
export async function GET_ACTIVE_DECORATION_KINDS(
  transaction,
  kinds
) {
  const request =
    new sql.Request(transaction);

  const parameterNames = [];

  kinds.forEach((kind, index) => {
    const parameterName =
      `decorationKind${index}`;

    parameterNames.push(
      `@${parameterName}`
    );

    request.input(
      parameterName,
      sql.NVarChar(50),
      kind
    );
  });

  return request.query(`
    SELECT
      Code
    FROM dbo.DecorationKinds
    WHERE
      IsActive = 1
      AND Code IN (
        ${parameterNames.join(', ')}
      );
  `);
}
