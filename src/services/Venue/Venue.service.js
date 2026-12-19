import sql from 'mssql';
import crypto from 'crypto';

import { connectDB } from '../../config/db.js';
import { listResponse } from '../../utils/listResponse.js';

import {
  GET_ACTIVE_SECTION_TYPES,
GET_ACTIVE_DECORATION_KINDS,
  GET_EXISTING_LOCALITIES,
GET_LOCALITY_OWNERSHIP,
INSERT_LOCALITY,
SOFT_DELETE_LOCALITY,
SOFT_DELETE_LOCALITY_SEATS,
UPDATE_LOCALITY,
  GET_EXISTING_SEATS_BY_LOCALITY,
SOFT_DELETE_SEAT,
UPDATE_SEAT,
GET_SEAT_OWNERSHIP,
INSERT_SEAT,
  LIST_VENUES,
  COUNT_VENUE_LOCALITIES,
  GET_ACTIVE_CURRENCY_BY_CODE,
  GET_ACTIVE_EVENT_FOR_VENUE,
  GET_VENUE_BY_ID,
  GET_VENUE_BY_SLUG_FOR_CREATE,
  GET_VENUE_BY_SLUG_FOR_UPDATE,
  GET_VENUE_FOR_DELETE,
  GET_VENUE_FOR_PUBLISH,
  GET_VENUE_FOR_UNPUBLISH,
  GET_VENUE_FOR_UPDATE,
  GET_VENUE_LOCALITIES,
  GET_VENUE_SEATS,
  INSERT_VENUE,
  PUBLISH_VENUE,
  SOFT_DELETE_VENUE,
  UNPUBLISH_VENUE,
  UPDATE_VENUE,
} from '../../database/queries/venueQueries.js';

/**
 * Parses a JSON string and returns an array.
 * Returns an empty array when the value is missing or invalid.
 */
function parseJsonArray(value) {
  if (!value) {
    return [];
  }

  try {
    const parsedValue = JSON.parse(value);

    return Array.isArray(parsedValue)
      ? parsedValue
      : [];
  } catch {
    return [];
  }
}

/**
 * Converts a venue name into a URL-safe slug.
 */
function slugifyVenueName(name) {
  const slug = String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'venue';
}

/**
 * Extracts the MIME type from an image data URL.
 *
 * Example:
 * data:image/png;base64,... -> image/png
 */
function getBackgroundImageMime(backgroundImage) {
  if (
    !backgroundImage ||
    !backgroundImage.startsWith('data:')
  ) {
    return null;
  }

  const match = backgroundImage.match(
    /^data:([^;,]+);base64,/i
  );

  return match?.[1] ?? null;
}

/**
 * Creates an API validation error.
 */
function createValidationError(
  field,
  message
) {
  const error = new Error(
    'Validation failed'
  );

  error.status = 400;
  error.code = 'VALIDATION_ERROR';
  error.details = {
    [field]: [message],
  };

  return error;
}

/**
 * Generates an available venue slug.
 *
 * Examples:
 * nuevo-venue
 * nuevo-venue-2
 * nuevo-venue-3
 */
/**
 * Creates an optimistic concurrency error.
 */
function createVersionConflictError(
  currentVersion,
  receivedVersion
) {
  const error = new Error(
    'Venue version does not match the current version'
  );

  error.status = 409;
  error.code = 'VERSION_CONFLICT';
  error.details = {
    currentVersion: Number(currentVersion),
    receivedVersion: Number(receivedVersion),
  };

  return error;
}

/**
 * Creates a venue not-found error.
 */
function createVenueNotFoundError() {
  const error = new Error(
    'Venue not found'
  );

  error.status = 404;
  error.code = 'NOT_FOUND';

  return error;
}

/**
 * Creates a conflict error.
 */
function createConflictError(message) {
  const error = new Error(message);

  error.status = 409;
  error.code = 'CONFLICT';

  return error;
}

/**
 * Normalizes a UUID for safe comparisons.
 */
function normalizeUuid(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase();
}

/**
 * Validates that an array does not contain
 * duplicated UUIDs.
 */
function validateUniqueIds(
  items,
  fieldName
) {
  const ids = new Set();

  for (const item of items) {
    const normalizedId =
      normalizeUuid(item.id);

    if (ids.has(normalizedId)) {
      throw createValidationError(
        fieldName,
        `Duplicated id: ${item.id}`
      );
    }

    ids.add(normalizedId);
  }
}

/**
 * Validates that seat IDs are not duplicated
 * across different localities.
 */
function validateUniqueSeatIds(localities) {
  const seatIds = new Set();

  for (const locality of localities) {
    for (const seat of locality.seats ?? []) {
      const normalizedSeatId =
        normalizeUuid(seat.id);

      if (
        seatIds.has(normalizedSeatId)
      ) {
        throw createValidationError(
          'localities.seats.id',
          `Duplicated seat id: ${seat.id}`
        );
      }

      seatIds.add(normalizedSeatId);
    }
  }
}

/**
 * Validates that decoration IDs are unique.
 */
function validateUniqueDecorationIds(
  decorations
) {
  validateUniqueIds(
    decorations,
    'decorations.id'
  );
}

/**
 * Returns the active section type mapping:
 *
 * standing -> 1
 * seated -> 2
 */
async function getSectionTypeMap(
  transaction
) {
  const result =
    await GET_ACTIVE_SECTION_TYPES(
      transaction
    );

  return new Map(
    result.recordset.map((row) => [
      String(row.Code)
        .trim()
        .toLowerCase(),

      Number(row.Id),
    ])
  );
}

/**
 * Validates locality types against
 * dbo.SectionTypes.
 */
function validateLocalityTypes(
  localities,
  sectionTypeMap
) {
  for (const locality of localities) {
    const localityType =
      String(locality.type)
        .trim()
        .toLowerCase();

    if (
      !sectionTypeMap.has(localityType)
    ) {
      throw createValidationError(
        'localities.type',
        `Invalid locality type: ${locality.type}`
      );
    }
  }
}

/**
 * Validates decoration kinds against
 * dbo.DecorationKinds.
 */
async function validateDecorationKinds(
  transaction,
  decorations
) {
  const uniqueKinds = [
    ...new Set(
      decorations.map(
        (decoration) =>
          String(decoration.kind)
            .trim()
            .toLowerCase()
      )
    ),
  ];

  if (!uniqueKinds.length) {
    return;
  }

  const result =
    await GET_ACTIVE_DECORATION_KINDS(
      transaction,
      uniqueKinds
    );

  const validKinds = new Set(
    result.recordset.map(
      (row) =>
        String(row.Code)
          .trim()
          .toLowerCase()
    )
  );

  const invalidKinds =
    uniqueKinds.filter(
      (kind) =>
        kind !== 'custom' &&
        !validKinds.has(kind)
    );

  if (invalidKinds.length) {
    throw createValidationError(
      'decorations.kind',
      `Invalid decoration kinds: ${invalidKinds.join(', ')}`
    );
  }
}

/**
 * Generates an available slug while excluding
 * the venue currently being updated.
 */
async function findAvailableVenueSlugForUpdate(
  transaction,
  venueName,
  venueId
) {
  const normalizedSlug =
    slugifyVenueName(venueName);

  const baseSlug =
    normalizedSlug
      .slice(0, 90)
      .replace(/-+$/g, '') ||
    'venue';

  for (
    let suffix = 1;
    suffix <= 10000;
    suffix += 1
  ) {
    const candidateSlug =
      suffix === 1
        ? baseSlug
        : `${baseSlug}-${suffix}`;

    const result =
      await GET_VENUE_BY_SLUG_FOR_UPDATE(
        transaction,
        {
          candidateSlug,
          venueId,
        }
      );

    if (!result.recordset.length) {
      return candidateSlug;
    }
  }

  throw createConflictError(
    'Unable to generate a unique venue slug'
  );
}

/**
 * Validates the complete venue state before
 * starting the database synchronization.
 */
function validateFullVenueState(body) {
  validateUniqueIds(
    body.localities,
    'localities.id'
  );

  validateUniqueSeatIds(
    body.localities
  );

  validateUniqueDecorationIds(
    body.decorations
  );

  for (
    let localityIndex = 0;
    localityIndex <
    body.localities.length;
    localityIndex += 1
  ) {
    const locality =
      body.localities[localityIndex];

    /*
     * Seat labels must be unique inside
     * the same locality because the database
     * has a unique index on LocalityId + Label.
     */
    const labels = new Set();

    for (const seat of locality.seats ?? []) {
      const normalizedLabel =
        String(seat.label)
          .trim()
          .toLowerCase();

      if (labels.has(normalizedLabel)) {
        throw createValidationError(
          `localities[${localityIndex}].seats.label`,
          `Duplicated seat label: ${seat.label}`
        );
      }

      labels.add(normalizedLabel);
    }
  }
}
async function findAvailableVenueSlug(
  transaction,
  venueName
) {
  const normalizedSlug =
    slugifyVenueName(venueName);

  const baseSlug =
    normalizedSlug
      .slice(0, 90)
      .replace(/-+$/g, '') ||
    'venue';

  for (
    let suffix = 1;
    suffix <= 10000;
    suffix += 1
  ) {
    const candidateSlug =
      suffix === 1
        ? baseSlug
        : `${baseSlug}-${suffix}`;

    const result =
      await GET_VENUE_BY_SLUG_FOR_CREATE(
        transaction,
        candidateSlug
      );

    if (!result.recordset.length) {
      return candidateSlug;
    }
  }

  throw createConflictError(
    'Unable to generate a unique venue slug'
  );
}

/**
 * Returns all active localities and seats for a venue.
 */
async function getVenueLocalities(
  venueId
) {
  const [
    localitiesResult,
    seatsResult,
  ] = await Promise.all([
    GET_VENUE_LOCALITIES(venueId),
    GET_VENUE_SEATS(venueId),
  ]);

  const seatsByLocality = new Map();

  for (
    const seat of
    seatsResult.recordset
  ) {
    const localityId = String(
      seat.localityId
    );

    if (
      !seatsByLocality.has(localityId)
    ) {
      seatsByLocality.set(
        localityId,
        []
      );
    }

    seatsByLocality
      .get(localityId)
      .push({
        id: seat.seatId,
        label: seat.seatLabel,

        posX:
          seat.posX == null
            ? null
            : Number(seat.posX),

        posY:
          seat.posY == null
            ? null
            : Number(seat.posY),

        rowLabel: seat.rowLabel,
        colLabel: seat.colLabel,

        displayOrder:
          seat.displayOrder == null
            ? 0
            : Number(
                seat.displayOrder
              ),

        status: seat.seatStatus,
        notes: seat.seatNotes,

        version:
          seat.seatVersion == null
            ? 1
            : Number(
                seat.seatVersion
              ),
      });
  }

  return localitiesResult.recordset.map(
    (locality) => {
      const localityId = String(
        locality.localityId
      );

      return {
        id: locality.localityId,
        name: locality.localityName,

        description:
          locality.localityDescription,

        type:
          locality.sectionTypeCode,

        color:
          locality.localityColor,

        sortOrder:
          locality.localitySortOrder == null
            ? 0
            : Number(
                locality.localitySortOrder
              ),

        defaultPriceCents:
          locality.defaultPriceCents == null
            ? 0
            : Number(
                locality.defaultPriceCents
              ),

        capacity:
          locality.localityCapacity == null
            ? null
            : Number(
                locality.localityCapacity
              ),

        polygon: parseJsonArray(
          locality.polygonJson
        ),

        tables: parseJsonArray(
          locality.tablesJson
        ),

        rounded: Boolean(
          locality.localityRounded
        ),

        roundedRadius:
          locality.roundedRadius == null
            ? null
            : Number(
                locality.roundedRadius
              ),

        fillStyle:
          locality.fillStyle,

        version:
          locality.localityVersion == null
            ? 1
            : Number(
                locality.localityVersion
              ),

        seats:
          seatsByLocality.get(
            localityId
          ) ?? [],
      };
    }
  );
}

/**
 * Creates a new unpublished venue.
 *
 * The venue is created without localities
 * and without decorations.
 */
/**
 * Synchronizes the complete seat state for one locality.
 *
 * Rules:
 * - Existing IDs from this locality are updated.
 * - New IDs are inserted.
 * - Existing seats omitted from the body are soft-deleted.
 * - A seat ID belonging to another locality is rejected.
 */
async function syncVenueSeats(
  transaction,
  {
    venueId,
    localityId,
    seats,
  }
) {
  const normalizedSeats =
    Array.isArray(seats)
      ? seats
      : [];

  validateUniqueIds(
    normalizedSeats,
    'localities.seats.id'
  );

  const existingSeatsResult =
    await GET_EXISTING_SEATS_BY_LOCALITY(
      transaction,
      {
        venueId,
        localityId,
      }
    );

  const existingSeatsById =
    new Map(
      existingSeatsResult.recordset.map(
        (seat) => [
          normalizeUuid(seat.Id),
          seat,
        ]
      )
    );

  const receivedSeatIds =
    new Set(
      normalizedSeats.map(
        (seat) =>
          normalizeUuid(seat.id)
      )
    );

  const seatsToDelete =
    existingSeatsResult.recordset.filter(
      (seat) =>
        !receivedSeatIds.has(
          normalizeUuid(seat.Id)
        ) &&
        !Boolean(seat.IsDeleted)
    );

  for (const seat of seatsToDelete) {
    await SOFT_DELETE_SEAT(
      transaction,
      {
        seatId: seat.Id,
        localityId,
      }
    );
  }

  for (
    let seatIndex = 0;
    seatIndex <
    normalizedSeats.length;
    seatIndex += 1
  ) {
    const seat =
      normalizedSeats[seatIndex];

    const normalizedSeatId =
      normalizeUuid(seat.id);

    const existingSeat =
      existingSeatsById.get(
        normalizedSeatId
      );

    const seatData = {
      seatId: seat.id,
      localityId,

      label: seat.label,

      posX: seat.posX,
      posY: seat.posY,

      rowLabel:
        seat.rowLabel || null,

      colLabel:
        seat.colLabel || null,

      displayOrder:
        seat.displayOrder ??
        seatIndex,

      status: seat.status,

      notes:
        seat.notes || null,
    };

    if (existingSeat) {
      await UPDATE_SEAT(
        transaction,
        seatData
      );

      continue;
    }

    const seatOwnershipResult =
      await GET_SEAT_OWNERSHIP(
        transaction,
        seat.id
      );

    if (
      seatOwnershipResult
        .recordset.length
    ) {
      throw createValidationError(
        `localities.seats[${seatIndex}].id`,
        `Seat id ${seat.id} already belongs to another locality`
      );
    }

    await INSERT_SEAT(
      transaction,
      seatData
    );
  }
}

/**
 * Synchronizes the complete locality and seat state
 * for a venue.
 *
 * Rules:
 * - Existing locality IDs from this venue are updated.
 * - New locality IDs are inserted.
 * - Localities omitted from the body are soft-deleted.
 * - Their active seats are also soft-deleted.
 * - A locality ID belonging to another venue is rejected.
 */
async function syncVenueLocalities(
  transaction,
  {
    venueId,
    localities,
    sectionTypeMap,
  }
) {
  const normalizedLocalities =
    Array.isArray(localities)
      ? localities
      : [];

  validateUniqueIds(
    normalizedLocalities,
    'localities.id'
  );

  validateUniqueSeatIds(
    normalizedLocalities
  );

  validateLocalityTypes(
    normalizedLocalities,
    sectionTypeMap
  );

  const existingLocalitiesResult =
    await GET_EXISTING_LOCALITIES(
      transaction,
      venueId
    );

  const existingLocalitiesById =
    new Map(
      existingLocalitiesResult.recordset.map(
        (locality) => [
          normalizeUuid(locality.Id),
          locality,
        ]
      )
    );

  const receivedLocalityIds =
    new Set(
      normalizedLocalities.map(
        (locality) =>
          normalizeUuid(locality.id)
      )
    );

  const localitiesToDelete =
    existingLocalitiesResult.recordset.filter(
      (locality) =>
        !receivedLocalityIds.has(
          normalizeUuid(locality.Id)
        ) &&
        !Boolean(locality.IsDeleted)
    );

  for (
    const locality of
    localitiesToDelete
  ) {
    await SOFT_DELETE_LOCALITY_SEATS(
      transaction,
      locality.Id
    );

    await SOFT_DELETE_LOCALITY(
      transaction,
      {
        localityId: locality.Id,
        venueId,
      }
    );
  }

  for (
    let localityIndex = 0;
    localityIndex <
    normalizedLocalities.length;
    localityIndex += 1
  ) {
    const locality =
      normalizedLocalities[
        localityIndex
      ];

    const existingLocality =
      existingLocalitiesById.get(
        normalizeUuid(locality.id)
      );

    const localityType =
      String(locality.type)
        .trim()
        .toLowerCase();

    const sectionTypeId =
      sectionTypeMap.get(
        localityType
      );

    const polygonJson =
      localityType === 'standing'
        ? JSON.stringify(
            locality.polygon
          )
        : null;

    const tablesJson =
      localityType === 'seated'
        ? JSON.stringify(
            locality.tables ?? []
          )
        : null;

    const capacity =
      localityType === 'standing'
        ? locality.capacity
        : null;

    const localitySeats =
      localityType === 'seated'
        ? locality.seats ?? []
        : [];

    const localityData = {
      localityId: locality.id,
      venueId,
      sectionTypeId,

      name: locality.name,

      description:
        locality.description ||
        null,

      color: locality.color,

      sortOrder:
        locality.sortOrder ??
        localityIndex,

      defaultPriceCents:
        locality.defaultPriceCents,

      capacity,
      polygonJson,

      tablesJson,

      rounded:
        locality.rounded ??
        false,

      roundedRadius:
        locality.roundedRadius ??
        null,

      fillStyle:
        locality.fillStyle ||
        'solid',
    };

    if (existingLocality) {
      await UPDATE_LOCALITY(
        transaction,
        localityData
      );

      await syncVenueSeats(
        transaction,
        {
          venueId,
          localityId:
            locality.id,
          seats: localitySeats,
        }
      );

      continue;
    }

    const ownershipResult =
      await GET_LOCALITY_OWNERSHIP(
        transaction,
        locality.id
      );

    if (
      ownershipResult.recordset.length
    ) {
      throw createValidationError(
        `localities[${localityIndex}].id`,
        `Locality id ${locality.id} already belongs to another venue`
      );
    }

    await INSERT_LOCALITY(
      transaction,
      localityData
    );

    await syncVenueSeats(
      transaction,
      {
        venueId,
        localityId:
          locality.id,
        seats: localitySeats,
      }
    );
  }
}
export async function createVenue({
  body,
  user,
}) {
  const createdById = user?.id;

  if (!createdById) {
    const error = new Error(
      'Authenticated user is required'
    );

    error.status = 401;
    error.code = 'UNAUTHORIZED';

    throw error;
  }

  const venueId = crypto.randomUUID();

  const currencyCode =
    body.currencyCode ?? 'GTQ';

  const backgroundImage =
    body.backgroundImage ?? null;

  const backgroundImageMime =
    getBackgroundImageMime(
      backgroundImage
    );

  const pool = await connectDB();

  const transaction =
    new sql.Transaction(pool);

  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted = true;

    const currencyResult =
      await GET_ACTIVE_CURRENCY_BY_CODE(
        transaction,
        currencyCode
      );

    if (!currencyResult.recordset.length) {
      throw createValidationError(
        'currencyCode',
        'currencyCode does not exist or is inactive'
      );
    }

    const currencyId =
      currencyResult.recordset[0].Id;

    const venueSlug =
      await findAvailableVenueSlug(
        transaction,
        body.name
      );

    await INSERT_VENUE(
      transaction,
      {
        venueId,
        slug: venueSlug,
        name: body.name,
        description:
          body.description || null,
        city:
          body.city || null,
        department:
          body.department || null,
        municipality:
          body.municipality || null,
        addressLine:
          body.addressLine || null,
        countryCode:
          body.countryCode || null,
        viewBoxWidth:
          body.viewBox.width,
        viewBoxHeight:
          body.viewBox.height,
        backgroundImage,
        backgroundImageMime,
        snapToGrid:
          body.snapToGrid ?? true,
        gridSize:
          body.gridSize ?? 2,
        currencyId,
        createdById,
      }
    );

    await transaction.commit();
    transactionCommitted = true;

    return getVenueById(venueId);
  } catch (error) {
    if (
      transactionStarted &&
      !transactionCommitted
    ) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error(
          'Venue transaction rollback failed:',
          rollbackError
        );
      }
    }

    if (
      error.number === 2601 ||
      error.number === 2627
    ) {
      const conflictError = new Error(
        'A venue with this slug already exists'
      );

      conflictError.status = 409;
      conflictError.code = 'CONFLICT';

      throw conflictError;
    }

    throw error;
  }
  }

/**
 * Returns a complete venue by ID.
 */
/**
 * Replaces the complete venue state.
 *
 * This operation:
 * - validates optimistic concurrency;
 * - updates the venue;
 * - synchronizes localities and seats;
 * - replaces decorations;
 * - increments the venue version;
 * - runs inside a single transaction.
 */
/**
 * Partially updates a venue.
 *
 * The venue ID comes exclusively from
 * the URL parameter.
 *
 * Fields omitted from the request body
 * keep their current values.
 */
export async function updateVenue({
  venueId,
  body,
  user,
}) {
  const updatedById = user?.id;

  if (!updatedById) {
    const error = new Error(
      'Authenticated user is required'
    );

    error.status = 401;
    error.code = 'UNAUTHORIZED';

    throw error;
  }

  const currentState =
    await getVenueById(venueId);

  const hasOwn = (key) =>
    Object.prototype.hasOwnProperty.call(
      body,
      key
    );

  const mergedBody = {
    name:
      hasOwn('name')
        ? body.name
        : currentState.name,

    description:
      hasOwn('description')
        ? body.description
        : currentState.description,

    city:
      hasOwn('city')
        ? body.city
        : currentState.city,

    department:
      hasOwn('department')
        ? body.department
        : currentState.department,

    municipality:
      hasOwn('municipality')
        ? body.municipality
        : currentState.municipality,

    addressLine:
      hasOwn('addressLine')
        ? body.addressLine
        : currentState.addressLine,

    countryCode:
      hasOwn('countryCode')
        ? body.countryCode
        : currentState.countryCode,

    viewBox: {
      width:
        body.viewBox &&
        Object.prototype.hasOwnProperty.call(
          body.viewBox,
          'width'
        )
          ? body.viewBox.width
          : currentState.viewBox.width,

      height:
        body.viewBox &&
        Object.prototype.hasOwnProperty.call(
          body.viewBox,
          'height'
        )
          ? body.viewBox.height
          : currentState.viewBox.height,
    },

    backgroundImage:
      hasOwn('backgroundImage')
        ? body.backgroundImage
        : currentState.backgroundImage,

    snapToGrid:
      hasOwn('snapToGrid')
        ? body.snapToGrid
        : currentState.snapToGrid,

    gridSize:
      hasOwn('gridSize')
        ? body.gridSize
        : currentState.gridSize,

    currency: {
      ...currentState.currency,
      ...(body.currency ?? {}),
    },

    localities:
      hasOwn('localities')
        ? body.localities
        : currentState.localities,

    decorations:
      hasOwn('decorations')
        ? body.decorations
        : currentState.decorations,

    version:
      hasOwn('version')
        ? body.version
        : currentState.version,
  };

  validateFullVenueState(
    mergedBody
  );

  const pool = await connectDB();

  const transaction =
    new sql.Transaction(pool);

  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted = true;

    const currentVenueResult =
      await GET_VENUE_FOR_UPDATE(
        transaction,
        venueId
      );

    if (
      !currentVenueResult.recordset.length
    ) {
      throw createVenueNotFoundError();
    }

    const currentVenue =
      currentVenueResult.recordset[0];

    const currentVersion =
      Number(currentVenue.Version);

    const receivedVersion =
      Number(mergedBody.version);

    if (
      currentVersion !==
      receivedVersion
    ) {
      throw createVersionConflictError(
        currentVersion,
        receivedVersion
      );
    }

    const currencyResult =
      await GET_ACTIVE_CURRENCY_BY_CODE(
        transaction,
        mergedBody.currency.code
      );

    if (
      !currencyResult.recordset.length
    ) {
      throw createValidationError(
        'currency.code',
        'Currency does not exist or is inactive'
      );
    }

    const currencyId =
      Number(
        currencyResult.recordset[0].Id
      );

    const sectionTypeMap =
      await getSectionTypeMap(
        transaction
      );

    validateLocalityTypes(
      mergedBody.localities,
      sectionTypeMap
    );

    await validateDecorationKinds(
      transaction,
      mergedBody.decorations
    );

    const nameChanged =
      String(currentVenue.Name) !==
      String(mergedBody.name);

    const venueSlug =
      nameChanged
        ? await findAvailableVenueSlugForUpdate(
            transaction,
            mergedBody.name,
            venueId
          )
        : currentVenue.Slug;

    const backgroundImage =
      mergedBody.backgroundImage ??
      null;

    const backgroundImageMime =
      getBackgroundImageMime(
        backgroundImage
      );

    const decorationsJson =
      JSON.stringify(
        mergedBody.decorations ?? []
      );

    const sectionsJson =
      JSON.stringify(
        mergedBody.localities ?? []
      );

    const updateVenueResult =
      await UPDATE_VENUE(
        transaction,
        {
          venueId,
          name: mergedBody.name,
          slug: venueSlug,
          description:
            mergedBody.description ||
            null,
          city:
            mergedBody.city || null,
          department:
            mergedBody.department || null,
          municipality:
            mergedBody.municipality || null,
          addressLine:
            mergedBody.addressLine ||
            null,
          countryCode:
            mergedBody.countryCode ||
            null,
          viewBoxWidth:
            mergedBody.viewBox.width,
          viewBoxHeight:
            mergedBody.viewBox.height,
          backgroundImage,
          backgroundImageMime,
          snapToGrid:
            mergedBody.snapToGrid,
          gridSize:
            mergedBody.gridSize,
          currencyId,
          sectionsJson,
          decorationsJson,
          updatedById,
          currentVersion,
        }
      );

    const affectedRows =
      Number(
        updateVenueResult
          .recordset[0]
          ?.affectedRows ?? 0
      );

    if (affectedRows !== 1) {
      throw createVersionConflictError(
        currentVersion,
        receivedVersion
      );
    }

    await syncVenueLocalities(
      transaction,
      {
        venueId,
        localities:
          mergedBody.localities,
        sectionTypeMap,
      }
    );

    await transaction.commit();

    transactionCommitted = true;

    return getVenueById(
      venueId
    );
  } catch (error) {
    if (
      transactionStarted &&
      !transactionCommitted
    ) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error(
          'Venue update rollback failed:',
          rollbackError
        );
      }
    }

    if (
      error.number === 2601 ||
      error.number === 2627
    ) {
      const conflictError =
        createConflictError(
          'A venue, locality or seat contains a duplicated unique value'
        );

      conflictError.details = {
        databaseError:
          error.message,
      };

      throw conflictError;
    }

    throw error;
  }

  }
/**
 * Soft-deletes a venue.
 *
 * A venue cannot be deleted while it has
 * active events with status "on_sale".
 */
export async function deleteVenue({
  venueId,
  user,
}) {
  const deletedById = user?.id;

  if (!deletedById) {
    const error = new Error(
      'Authenticated user is required'
    );

    error.status = 401;
    error.code = 'UNAUTHORIZED';

    throw error;
  }

  const pool = await connectDB();

  const transaction =
    new sql.Transaction(pool);

  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted = true;

    const venueResult =
      await GET_VENUE_FOR_DELETE(
        transaction,
        venueId
      );

    if (!venueResult.recordset.length) {
      throw createVenueNotFoundError();
    }

    const eventsResult =
      await GET_ACTIVE_EVENT_FOR_VENUE(
        transaction,
        venueId
      );

    if (eventsResult.recordset.length) {
      const error = new Error(
        'Venue has active events'
      );

      error.status = 409;
      error.code =
        'VENUE_HAS_ACTIVE_EVENTS';

      throw error;
    }

    const deleteResult =
      await SOFT_DELETE_VENUE(
        transaction,
        {
          venueId,
          deletedById,
        }
      );

    const affectedRows = Number(
      deleteResult.recordset[0]
        ?.affectedRows ?? 0
    );

    if (affectedRows !== 1) {
      throw createVenueNotFoundError();
    }

    await transaction.commit();

    transactionCommitted = true;
  } catch (error) {
    if (
      transactionStarted &&
      !transactionCommitted
    ) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error(
          'Venue delete rollback failed:',
          rollbackError
        );
      }
    }

    throw error;
  }
  }
/**
 * Publishes a venue.
 *
 * Requirements:
 * - Authenticated user.
 * - Venue must exist and not be deleted.
 * - Venue must contain at least one active locality.
 *
 * Returns:
 * {
 *   isPublished: true,
 *   publishedAt: Date
 * }
 */
export async function publishVenue({
  venueId,
  user,
}) {
  const publishedById = user?.id;

  if (!publishedById) {
    const error = new Error(
      'Authenticated user is required'
    );

    error.status = 401;
    error.code = 'UNAUTHORIZED';

    throw error;
  }

  const pool = await connectDB();

  const transaction =
    new sql.Transaction(pool);

  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted = true;

    const venueResult =
      await GET_VENUE_FOR_PUBLISH(
        transaction,
        venueId
      );

    if (!venueResult.recordset.length) {
      throw createVenueNotFoundError();
    }

    const localityResult =
      await COUNT_VENUE_LOCALITIES(
        transaction,
        venueId
      );

    const localityCount = Number(
      localityResult.recordset[0]
        ?.localityCount ?? 0
    );

    if (localityCount < 1) {
      const error = new Error(
        'Venue must contain at least one locality before publishing'
      );

      error.status = 422;
      error.code =
        'VENUE_HAS_NO_LOCALITIES';

      throw error;
    }

    const publishResult =
      await PUBLISH_VENUE(
        transaction,
        {
          venueId,
          publishedById,
        }
      );

    const affectedRows = Number(
      publishResult.recordsets?.[0]?.[0]
        ?.affectedRows ?? 0
    );

    if (affectedRows !== 1) {
      throw createVenueNotFoundError();
    }

    const publishedVenue =
      publishResult.recordsets?.[1]?.[0];

    await transaction.commit();

    transactionCommitted = true;

    return {
      isPublished: Boolean(
        publishedVenue?.IsPublished
      ),
      publishedAt:
        publishedVenue?.PublishedAt ??
        null,
    };
  } catch (error) {
    if (
      transactionStarted &&
      !transactionCommitted
    ) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error(
          'Venue publish rollback failed:',
          rollbackError
        );
      }
    }

    throw error;
  }
  }
export async function unpublishVenue({
  venueId,
  user,
}) {
  const pool = await connectDB();

  const transaction =
    new sql.Transaction(pool);

  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    await transaction.begin();

    transactionStarted = true;

    const venueResult =
      await GET_VENUE_FOR_UNPUBLISH(
        transaction,
        venueId
      );

    if (
      venueResult.recordset.length === 0
    ) {
      throw createVenueNotFoundError();
    }

    const unpublishResult =
      await UNPUBLISH_VENUE(
        transaction,
        {
          venueId,
          adminId: user.id,
        }
      );

    const venue =
      unpublishResult.recordsets?.[1]?.[0];

    await transaction.commit();

    transactionCommitted = true;

    return {
      isPublished: Boolean(
        venue?.IsPublished
      ),
    };
  } catch (error) {
    if (
      transactionStarted &&
      !transactionCommitted
    ) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error(
          'Venue unpublish rollback failed:',
          rollbackError
        );
      }
    }

    throw error;
  }
  }
export async function getVenueById(
  venueId
) {
  const result =
    await GET_VENUE_BY_ID(
      venueId
    );

  if (!result.recordset.length) {
    throw createVenueNotFoundError();
  }

  const venue = result.recordset[0];

  const localities =
    await getVenueLocalities(
      venueId
    );

  return {
    id: venue.Id,
    slug: venue.Slug,
    name: venue.Name,
    description: venue.Description,
    city: venue.City,
    department: venue.Department,
    municipality: venue.Municipality,
    addressLine: venue.AddressLine,
    countryCode: venue.CountryCode,

    viewBox: {
      width:
        venue.ViewBoxWidth == null
          ? null
          : Number(
              venue.ViewBoxWidth
            ),

      height:
        venue.ViewBoxHeight == null
          ? null
          : Number(
              venue.ViewBoxHeight
            ),
    },

    backgroundImage:
      venue.BackgroundImage,

    backgroundImageMime:
      venue.BackgroundImageMime,

    snapToGrid: Boolean(
      venue.SnapToGrid
    ),

    gridSize:
      venue.GridSize == null
        ? null
        : Number(
            venue.GridSize
          ),

    currency: {
      id: venue.CurrencyId,
      code: venue.CurrencyCode,
      symbol: venue.CurrencySymbol,
    },

    localities,

    decorations: parseJsonArray(
      venue.DecorationsJson
    ),

    isPublished: Boolean(
      venue.IsPublished
    ),

    publishedAt: venue.PublishedAt,
    createdAt: venue.CreatedAt,
    updatedAt: venue.UpdatedAt,

    version: Number(
      venue.Version
    ),
  };
}

/**
 * Returns a paginated and filtered venue list.
 */
export async function listVenues(
  listOptions
) {
  const {
    page,
    limit,
    offset,
    sort,
    filters,
  } = listOptions;

  const where = [
    'v.IsDeleted = 0',
  ];

  const params = {};

  if (
    filters.published !== undefined
  ) {
    const published =
      String(filters.published)
        .toLowerCase();

    if (
      published !== 'true' &&
      published !== 'false'
    ) {
      throw createValidationError(
        'published',
        'published must be true or false'
      );
    }

    params.published =
      published === 'true';

    where.push(
      'v.IsPublished = @published'
    );
  }

  if (filters.city) {
    params.city = `%${filters.city}%`;

    where.push(
      'v.City LIKE @city'
    );
  }

  if (filters.countryCode) {
    params.countryCode =
      filters.countryCode;

    where.push(
      'v.CountryCode = @countryCode'
    );
  }

  if (filters.q) {
    params.q = `%${filters.q}%`;

    where.push(`
      (
        v.Name LIKE @q
        OR v.Slug LIKE @q
        OR v.Description LIKE @q
      )
    `);
  }

  const sortMap = {
    createdAt: 'v.CreatedAt',
    updatedAt: 'v.UpdatedAt',
    name: 'v.Name',
    slug: 'v.Slug',
    publishedAt: 'v.PublishedAt',
  };

  const sortColumn =
    sortMap[sort.field] ??
    'v.CreatedAt';

  const sortDirection =
    sort.direction === 'ASC'
      ? 'ASC'
      : 'DESC';

  const whereClause =
    `WHERE ${where.join(
      '\n AND '
    )}`;

  const orderBy =
    `${sortColumn} ${sortDirection}`;

  const result =
    await LIST_VENUES({
      offset,
      limit,
      whereClause,
      orderBy,
      params,
    });

  const rows =
    result.recordsets?.[0] ?? [];

  const total =
    Number(
      result.recordsets?.[1]?.[0]
        ?.total ?? 0
    );

  const data = rows.map(
    (venue) => ({
      id: venue.Id,
      slug: venue.Slug,
      name: venue.Name,

      description:
        venue.Description,

      city: venue.City,

      department:
        venue.Department,

      municipality:
        venue.Municipality,

      addressLine:
        venue.AddressLine,

      countryCode:
        venue.CountryCode,

      isPublished:
        Boolean(
          venue.IsPublished
        ),

      publishedAt:
        venue.PublishedAt,

      createdAt:
        venue.CreatedAt,

      updatedAt:
        venue.UpdatedAt,

      version:
        Number(
          venue.Version
        ),
    })
  );

  return listResponse({
    data,
    total,
    page,
    limit,
  });
}

