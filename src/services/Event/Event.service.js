import sql from 'mssql';
import crypto from 'crypto';
import { connectDB } from '../../config/db.js';

import {
  LIST_PUBLIC_CATALOG_EVENTS,
  LIST_PUBLIC_CATALOG_DISCOUNTS,
  GET_PUBLIC_EVENT_IMAGES,
  GET_ADMIN_EVENT_IMAGES,
  GET_ADMIN_EVENT_IMAGE_BY_ID,
  DEACTIVATE_ADMIN_EVENT_COVER,
  INSERT_ADMIN_EVENT_IMAGE,
  UPDATE_ADMIN_EVENT_IMAGE,
  // Event administration
  GET_ADMIN_EVENT_BY_ID,
  UPDATE_ADMIN_EVENT,

  SOFT_DELETE_ADMIN_EVENT_IMAGE,

 // Localities administration
GET_ADMIN_LOCALITY_BY_ID,
INSERT_ADMIN_LOCALITY,
UPDATE_ADMIN_LOCALITY,
SOFT_DELETE_ADMIN_LOCALITY,


// Tiers administration
GET_ADMIN_TIER_BY_ID,
INSERT_ADMIN_TIER,
UPDATE_ADMIN_TIER,
SOFT_DELETE_ADMIN_TIER,
REPLACE_ADMIN_TIER_LOCALITIES,
  GET_ADMIN_PROMOTERS,

  LIST_ADMIN_CURRENCIES,
  GET_PUBLIC_EVENT_BY_SLUG,
  GET_PUBLIC_EVENT_POLICIES,
  GET_PUBLIC_EVENT_TIERS,
  GET_EVENT_EMBED,
  GET_EVENT_INVENTORY,
  GET_EVENT_LOCALITIES,
  GET_EVENT_SEATS,
  GET_EVENT_TIER_LOCALITIES,
  GET_EVENT_TIERS,
  INSERT_EVENT,
  LIST_PUBLIC_EVENTS,
  LIST_PUBLIC_HERO_EVENTS,
  LIST_ADMIN_EVENTS,
  GET_EVENT_BY_ID,
  GET_EVENT_FOR_UPDATE,
  UPDATE_EVENT,
  GET_EVENT_FOR_PUBLISH,
  GET_VENUE_PUBLISH_STATUS,
  COUNT_EVENT_ACTIVE_TIERS,
  PUBLISH_EVENT,
  GET_EVENT_FOR_TIER,
  GET_VENUE_LOCALITY_IDS,
  GET_TIER_FOR_UPDATE,
  INSERT_TIER,
  UPDATE_TIER,
  DELETE_TIER_LOCALITIES,
  INSERT_TIER_LOCALITY,
  DELETE_TIER,
} from '../../database/queries/eventQueries.js';

import { GET_ACTIVE_CURRENCY_BY_CODE } from '../../database/queries/venueQueries.js';

/**
 * Parses a JSON string and returns an array.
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
 * Normalizes a venue background image.
 */
function normalizeBackgroundImage(
  backgroundImage,
  backgroundImageMime
) {
  if (!backgroundImage) {
    return null;
  }

  if (
    backgroundImage.startsWith('data:') ||
    backgroundImage.startsWith('http://') ||
    backgroundImage.startsWith('https://')
  ) {
    return backgroundImage;
  }

  const mimeType =
    backgroundImageMime || 'image/png';

  return `data:${mimeType};base64,${backgroundImage}`;
}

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

/**
 * Creates a new event.
 */
export async function createEvent(req) {
  const body = req.body;

  const eventId =
    crypto.randomUUID();

  const createdById =
    req.user?.id ?? null;

  try {
    const result = await INSERT_EVENT({
      eventId,

      venueId:
        body.venueId,

      slug:
        body.slug,

      name:
        body.name,

      description:
        body.description ?? null,

      startsAt:
        body.startsAt
          ? new Date(body.startsAt)
          : null,

      endsAt:
        body.endsAt
          ? new Date(body.endsAt)
          : null,

      doorsOpenAt:
        body.doorsOpenAt
          ? new Date(body.doorsOpenAt)
          : null,

      saleStartsAt:
        body.saleStartsAt
          ? new Date(body.saleStartsAt)
          : null,

      saleEndsAt:
        body.saleEndsAt
          ? new Date(body.saleEndsAt)
          : null,

      eventStatusId:
        body.eventStatusId,

      currencyId:
        body.currencyId,

      sectionsJson:
        body.sectionsJson ?? null,

      decorationsJson:
        body.decorationsJson ?? null,

      totalCapacity:
        body.totalCapacity,

      totalSeats:
        body.totalSeats ?? null,

      capacityOverride:
        body.capacityOverride ?? null,

      venueNameSnapshot:
        body.venueNameSnapshot ?? null,

      createdById,

      promoterId:
        body.promoterId ?? null,

      categoryId:
        body.categoryId ?? null,

      city:
        body.city ?? null,

      addressLine:
        body.addressLine ?? null,

      coverImageUrl:
        body.coverImageUrl ?? null,

      inCatalog:
        body.inCatalog ?? false,

      tagline:
        body.tagline ?? null,

      tagsJson:
        body.tagsJson ?? null,

      minPriceCents:
        body.minPriceCents ?? null,

      maxPriceCents:
        body.maxPriceCents ?? null,

      viewersCount:
        body.viewersCount ?? 0,
    });

    return result.recordset[0];
  } catch (error) {
    if (
      error.number === 2627 ||
      error.number === 2601
    ) {
      throw createHttpError(
        'An event with this slug already exists',
        409,
        'CONFLICT'
      );
    }

    throw error;
  }
}

/**
 * Lists public events.
 */
export async function listEvents(query) {
  const isHero =
    query.hero === true ||
    query.hero === 'true';

  if (isHero) {
    const result =
      await LIST_PUBLIC_HERO_EVENTS();

    return {
      data: result.recordset.map(
        (row) => ({
          slug: row.slug,
          name: row.name,
          category: row.category,
          status: row.status,

          imageUrl:
            row.imageUrl,

          imageAlt:
            row.imageAlt,

          startsAt:
            row.startsAt,

          endsAt:
            row.endsAt,

          badgeLoc:
            row.badgeLoc,

          venue:
            row.venue,

          city:
            row.city,

          description:
            row.description,

          tagline:
            row.tagline,

          viewersCount:
            row.viewersCount == null
              ? 0
              : Number(
                  row.viewersCount
                ),

          minPriceCents:
            row.minPriceCents == null
              ? null
              : Number(
                  row.minPriceCents
                ),

          currencySymbol:
            row.currencySymbol,

          currencyCode:
            row.currencyCode,
        })
      ),
    };
  }

  const isCatalog =
    query.catalog === true ||
    query.catalog === 'true';

  if (isCatalog) {
    const result =
      await LIST_PUBLIC_CATALOG_EVENTS({
        categoryCode:
          query.category || null,
      });

    const discountsResult =
      await LIST_PUBLIC_CATALOG_DISCOUNTS();

    const discountsBySlug =
      new Map();

    for (
      const discountRow
      of discountsResult.recordset
    ) {
      const slug =
        discountRow.eventSlug;

      if (
        !discountsBySlug.has(slug)
      ) {
        discountsBySlug.set(
          slug,
          []
        );
      }

      discountsBySlug
        .get(slug)
        .push({
          discountType:
            discountRow
              .discountType,

          concept:
            discountRow.concept,

          startDate:
            discountRow
              .startDate,

          endDate:
            discountRow
              .endDate,
        });
    }

    return {
      data: result.recordset.map(
        (row) => ({
          slug:
            row.slug,

          name:
            row.name,

          category:
            row.categoryCode ===
            'conferences'
              ? 'Conferencias'
              : row.category,

          categoryCode:
            row.categoryCode,

          status:
            row.status,

          imageUrl:
            row.imageUrl ?? null,

          imageAlt:
            row.imageAlt ?? null,

          startsAt:
            row.startsAt,

          endsAt:
            row.endsAt,

          venue:
            row.venue,

          city:
            row.city,

          address:
            row.address,

          description:
            row.description,

          tagline:
            row.tagline,

          viewersCount:
            row.viewersCount == null
              ? 0
              : Number(
                  row.viewersCount
                ),

          minPriceCents:
            row.minPriceCents == null
              ? null
              : Number(
                  row.minPriceCents
                ),

          maxPriceCents:
            row.maxPriceCents == null
              ? null
              : Number(
                  row.maxPriceCents
                ),

          tags:
            parseJsonArray(
              row.tagsJson
            ),

          currencySymbol:
            row.currencySymbol,

          currencyCode:
            row.currencyCode,

          discounts:
            discountsBySlug.get(
              row.slug
            ) ?? [],
        })
      ),
    };
  }

  const {
    page = 1,
    limit = 20,
    category,
    promoter,
    city,
    fromDate,
    toDate,
    q,
    sort = 'startsAt:asc',
  } = query;

  const normalizedPage =
    Number(page);

  const normalizedLimit =
    Number(limit);

  const offset =
    (normalizedPage - 1) *
    normalizedLimit;

  const orderByMap = {
    'startsAt:asc':
      'e.StartsAt ASC',

    'startsAt:desc':
      'e.StartsAt DESC',

    'viewers:desc':
      'e.ViewersCount DESC, e.StartsAt ASC',
  };

  const orderBy =
    orderByMap[sort] ??
    orderByMap['startsAt:asc'];

  const result =
    await LIST_PUBLIC_EVENTS({
      offset,
      limit: normalizedLimit,
      category,
      promoter,
      city,

      fromDate:
        fromDate
          ? new Date(fromDate)
          : null,

      toDate:
        toDate
          ? new Date(toDate)
          : null,

      search: q,
      orderBy,
    });

  const total =
    result.recordset.length > 0
      ? Number(
          result.recordset[0]
            .totalRows
        )
      : 0;

  const data =
    result.recordset.map(
      (row) => ({
        id:
          row.id,

        slug:
          row.slug,

        name:
          row.name,

        tagline:
          row.tagline,

        coverImageUrl:
          row.coverImageUrl,

        city:
          row.city,

        addressLine:
          row.addressLine,

        startsAt:
          row.startsAt,

        endsAt:
          row.endsAt,

        doorsOpenAt:
          row.doorsOpenAt,

        status: {
          id:
            row.statusId,

          code:
            row.statusCode,

          name:
            row.statusName,
        },

        category:
          row.categoryId == null
            ? null
            : {
                id:
                  row.categoryId,

                code:
                  row.categoryCode,

                name:
                  row.categoryName,

                color:
                  row.categoryColor,
              },

        promoter:
          row.promoterId == null
            ? null
            : {
                id:
                  row.promoterId,

                name:
                  row.promoterName,

                slug:
                  row.promoterSlug,

                logoUrl:
                  row.promoterLogoUrl,
              },

        venue:
          row.venueId == null
            ? null
            : {
                id:
                  row.venueId,

                slug:
                  row.venueSlug,

                name:
                  row.venueName,
              },

        minPriceCents:
          row.minPriceCents == null
            ? null
            : Number(
                row.minPriceCents
              ),

        maxPriceCents:
          row.maxPriceCents == null
            ? null
            : Number(
                row.maxPriceCents
              ),

        currency:
          row.currencyId == null
            ? null
            : {
                id:
                  row.currencyId,

                code:
                  row.currencyCode,

                symbol:
                  row.currencySymbol,
              },

        viewersCount:
          row.viewersCount == null
            ? 0
            : Number(
                row.viewersCount
              ),
      })
    );

  return {
    data,

    meta: {
      page:
        normalizedPage,

      limit:
        normalizedLimit,

      total,

      hasMore:
        offset +
          data.length <
        total,
    },
  };
}

/**
 * Returns base information
 * for a public event by slug.
 */
export async function getPublicEventBySlug(
  slug
) {
  const [
    eventResult,
    policiesResult,
  ] = await Promise.all([
    GET_PUBLIC_EVENT_BY_SLUG(
      slug
    ),

    GET_PUBLIC_EVENT_POLICIES(
      slug
    ),
  ]);

  if (!eventResult.recordset.length) {
    throw createHttpError(
      'Event not found',
      404,
      'EVENT_NOT_FOUND'
    );
  }

  const row =
    eventResult.recordset[0];

  return {
    slug:
      row.slug,

    name:
      row.name,

    category:
      row.category,

    categoryCode:
      row.categoryCode,

    status:
      row.status,

    startsAt:
      row.startsAt,

    endsAt:
      row.endsAt,

    doorsOpenAt:
      row.doorsOpenAt,

    badgeLoc:
      row.badgeLoc,

    venue:
      row.venue,

    seatmapSlug:
      row.seatmapSlug ?? null,

    city:
      row.city,

    address:
      row.address,

    description:
      row.description,

    tagline:
      row.tagline,

    viewersCount:
      row.viewersCount == null
        ? 0
        : Number(
            row.viewersCount
          ),

    tags:
      parseJsonArray(
        row.tagsJson
      ),

    minPriceCents:
      row.minPriceCents == null
        ? null
        : Number(
            row.minPriceCents
          ),

    maxPriceCents:
      row.maxPriceCents == null
        ? null
        : Number(
            row.maxPriceCents
          ),

    inCatalog:
      Boolean(
        row.inCatalog
      ),

    currencySymbol:
      row.currencySymbol,

    currencyCode:
      row.currencyCode,

    coverImageUrl:
      row.coverImageUrl ?? null,

    coverImageAlt:
      row.coverImageAlt ?? null,

    policies:
      policiesResult.recordset.map(
        (policy) => ({
          title:
            policy.title,

          description:
            policy.description,

          displayOrder:
            Number(
              policy.displayOrder ?? 0
            ),
        })
      ),
  };
}

/**
 * Returns active public tiers
 * for a public event by slug.
 */
export async function getPublicEventTiers(
  slug
) {
  const result =
    await GET_PUBLIC_EVENT_TIERS(
      slug
    );

  return {
    data: result.recordset.map(
      (row) => ({
        id:
          row.id,

        name:
          row.name,

        description:
          row.description ?? null,

        tagline:
          row.tagline ?? null,

        priceCents:
          row.priceCents == null
            ? null
            : Number(
                row.priceCents
              ),

        serviceFeeType:
          row.serviceFeeType ??
          'fixed',

        serviceFeeValue:
          row.serviceFeeValue == null
            ? 0
            : Number(
                row.serviceFeeValue
              ),


        currencySymbol:
          row.currencySymbol,

        totalQuantity:
          row.totalQuantity == null
            ? null
            : Number(
                row.totalQuantity
              ),

        maxPerOrder:
          row.maxPerOrder == null
            ? null
            : Number(
                row.maxPerOrder
              ),

        displayOrder:
          Number(
            row.displayOrder ?? 0
          ),
      })
    ),
  };
}
/**
 * Returns all information required
 * by the public event map embed.
 */
export async function getEventEmbed(
  eventSlug
) {
  const eventResult =
    await GET_EVENT_EMBED(
      eventSlug
    );

  if (
    !eventResult.recordset.length
  ) {
    throw createHttpError(
      'Event not found',
      404,
      'EVENT_NOT_FOUND'
    );
  }

  const eventRow =
    eventResult.recordset[0];

  const currentDate =
    new Date();

  if (
    eventRow.eventStatusCode !==
    'on_sale'
  ) {
    throw createHttpError(
      'Event is not currently on sale',
      404,
      'EVENT_NOT_ON_SALE'
    );
  }

  if (
    eventRow.eventSaleStartsAt &&
    new Date(
      eventRow.eventSaleStartsAt
    ) > currentDate
  ) {
    throw createHttpError(
      'Event sales have not started',
      404,
      'EVENT_NOT_ON_SALE'
    );
  }

  if (
    eventRow.eventSaleEndsAt &&
    new Date(
      eventRow.eventSaleEndsAt
    ) < currentDate
  ) {
    throw createHttpError(
      'Event sales have ended',
      404,
      'EVENT_NOT_ON_SALE'
    );
  }

  if (
    !Boolean(
      eventRow.venueIsPublished
    )
  ) {
    throw createHttpError(
      'Venue is not published',
      404,
      'VENUE_NOT_PUBLISHED'
    );
  }

  const [
    localitiesResult,
    seatsResult,
    tiersResult,
    tierLocalitiesResult,
    inventoryResult,
  ] = await Promise.all([
    GET_EVENT_LOCALITIES(
      eventRow.venueId
    ),

    GET_EVENT_SEATS(
      eventRow.venueId,
      eventRow.eventId
    ),

    GET_EVENT_TIERS(
      eventRow.eventId
    ),

    GET_EVENT_TIER_LOCALITIES(
      eventRow.eventId
    ),

    GET_EVENT_INVENTORY(
      eventRow.eventId
    ),
  ]);

  const seatsByLocality =
    new Map();

  for (
    const seatRow of
    seatsResult.recordset
  ) {
    const localityId =
      String(
        seatRow.localityId
      );

    if (
      !seatsByLocality.has(
        localityId
      )
    ) {
      seatsByLocality.set(
        localityId,
        []
      );
    }

    seatsByLocality
      .get(localityId)
      .push({
        id:
          seatRow.seatId,

        label:
          seatRow.seatLabel,

        x:
          seatRow.positionX ==
          null
            ? null
            : Number(
                seatRow.positionX
              ),

        y:
          seatRow.positionY ==
          null
            ? null
            : Number(
                seatRow.positionY
              ),

        status:
          seatRow.seatStatus,
      });
  }

  const localityTypeById =
    new Map();

  const localities =
    localitiesResult.recordset.map(
      (localityRow) => {
        const localityId =
          String(
            localityRow.localityId
          );

        localityTypeById.set(
          localityId,
          localityRow
            .sectionTypeCode
        );

        const locality = {
          id:
            localityRow.localityId,

          name:
            localityRow
              .localityName,

          type:
            localityRow
              .sectionTypeCode,

          color:
            localityRow
              .localityColor,

          defaultPriceCents:
            localityRow
              .defaultPriceCents ==
            null
              ? null
              : Number(
                  localityRow
                    .defaultPriceCents
                ),

          capacity:
            localityRow
              .localityCapacity ==
            null
              ? null
              : Number(
                  localityRow
                    .localityCapacity
                ),

          polygon:
            parseJsonArray(
              localityRow
                .polygonJson
            ),

          tables:
            parseJsonArray(
              localityRow
                .tablesJson
            ),

          rounded:
            Boolean(
              localityRow
                .localityRounded
            ),

          roundedRadius:
            localityRow
              .roundedRadius ==
            null
              ? null
              : Number(
                  localityRow
                    .roundedRadius
                ),

          fillStyle:
            localityRow
              .fillStyle,
        };

        if (
          localityRow
            .sectionTypeCode ===
          'seated'
        ) {
          locality.seats =
            seatsByLocality.get(
              localityId
            ) ?? [];
        }

        return locality;
      }
    );

  const localityIdsByTier =
    new Map();

  for (
    const relation of
    tierLocalitiesResult.recordset
  ) {
    const tierId =
      String(
        relation.tierId
      );

    if (
      !localityIdsByTier.has(
        tierId
      )
    ) {
      localityIdsByTier.set(
        tierId,
        []
      );
    }

    localityIdsByTier
      .get(tierId)
      .push(
        String(
          relation.localityId
        )
      );
  }

  const consumedQuantityByTier =
    new Map();

  for (
    const inventoryRow of
    inventoryResult.recordset
  ) {
    consumedQuantityByTier.set(
      String(
        inventoryRow.tierId
      ),

      Number(
        inventoryRow
          .consumedQuantity ?? 0
      )
    );
  }

  const tiers =
    tiersResult.recordset.map(
      (tierRow) => {
        const tierId =
          String(
            tierRow.tierId
          );

        const localityIds =
          localityIdsByTier.get(
            tierId
          ) ?? [];

        const containsSeatedLocality =
          localityIds.some(
            (localityId) =>
              localityTypeById.get(
                localityId
              ) === 'seated'
          );

        let remainingQuantity;

        if (
          containsSeatedLocality
        ) {
          remainingQuantity =
            localityIds.reduce(
              (
                total,
                localityId
              ) => {
                const localitySeats =
                  seatsByLocality.get(
                    localityId
                  ) ?? [];

                const availableSeats =
                  localitySeats.filter(
                    (seat) =>
                      seat.status ===
                      'available'
                  ).length;

                return (
                  total +
                  availableSeats
                );
              },
              0
            );
        } else {
          const totalQuantity =
            Number(
              tierRow
                .tierTotalQuantity ??
                0
            );

          const consumedQuantity =
            consumedQuantityByTier.get(
              tierId
            ) ?? 0;

          remainingQuantity =
            Math.max(
              totalQuantity -
                consumedQuantity,
              0
            );
        }

        return {
          id:
            tierRow.tierId,

          code:
            tierRow.tierCode,

          name:
            tierRow.tierName,

          description:
            tierRow
              .tierDescription,

          tagline:
            tierRow
              .tierTagline,

          priceCents:
            tierRow
              .tierPriceCents ==
            null
              ? null
              : Number(
                  tierRow
                    .tierPriceCents
                ),

          serviceFeeType:
            tierRow
              .tierServiceFeeType ??
            'fixed',

          serviceFeeValue:
            tierRow
              .tierServiceFeeValue ==
            null
              ? 0
              : Number(
                  tierRow
                    .tierServiceFeeValue
                ),


          maxPerOrder:
            tierRow
              .tierMaxPerOrder ==
            null
              ? null
              : Number(
                  tierRow
                    .tierMaxPerOrder
                ),

          totalQuantity:
            tierRow
              .tierTotalQuantity ==
            null
              ? null
              : Number(
                  tierRow
                    .tierTotalQuantity
                ),

          remainingQuantity,

          displayOrder:
            Number(
              tierRow
                .tierDisplayOrder ??
                0
            ),

          localityIds,
        };
      }
    );

  return {
    event: {
      id:
        eventRow.eventId,

      slug:
        eventRow.eventSlug,

      name:
        eventRow.eventName,

      description:
        eventRow
          .eventDescription,

      tagline:
        eventRow.eventTagline,

      coverImageUrl:
        eventRow
          .eventCoverImageUrl,

      city:
        eventRow.eventCity,

      addressLine:
        eventRow
          .eventAddressLine,

      startsAt:
        eventRow.eventStartsAt,

      endsAt:
        eventRow.eventEndsAt,

      doorsOpenAt:
        eventRow
          .eventDoorsOpenAt,

      saleStartsAt:
        eventRow
          .eventSaleStartsAt,

      saleEndsAt:
        eventRow
          .eventSaleEndsAt,

      status: {
        code:
          eventRow
            .eventStatusCode,

        name:
          eventRow
            .eventStatusName,
      },

      tags:
        parseJsonArray(
          eventRow
            .eventTagsJson
        ),
    },

    venue: {
      id:
        eventRow.venueId,

      slug:
        eventRow.venueSlug,

      name:
        eventRow.venueName,

      viewBox: {
        width:
          eventRow
            .venueViewBoxWidth ==
          null
            ? null
            : Number(
                eventRow
                  .venueViewBoxWidth
              ),

        height:
          eventRow
            .venueViewBoxHeight ==
          null
            ? null
            : Number(
                eventRow
                  .venueViewBoxHeight
              ),
      },

      backgroundImage:
        normalizeBackgroundImage(
          eventRow
            .venueBackgroundImage,

          eventRow
            .venueBackgroundImageMime
        ),

      snapToGrid:
        Boolean(
          eventRow
            .venueSnapToGrid
        ),

      gridSize:
        eventRow
          .venueGridSize ==
        null
          ? null
          : Number(
              eventRow
                .venueGridSize
            ),

      decorations:
        parseJsonArray(
          eventRow
            .venueDecorationsJson
        ),
    },

    localities,
    tiers,

    promoter:
      eventRow.promoterId == null
        ? null
        : {
            id:
              eventRow.promoterId,

            name:
              eventRow.promoterName,

            slug:
              eventRow.promoterSlug,

            logoUrl:
              eventRow
                .promoterLogoUrl,
          },

    currency: {
      code:
        eventRow.currencyCode,

      symbol:
        eventRow
          .currencySymbol,

      decimalPlaces:
        Number(
          eventRow
            .currencyDecimalPlaces
        ),
    },

    cartKey:
      `evt-${String(
        eventRow.eventId
      )
        .replaceAll('-', '')
        .slice(0, 8)}`,
  };
}


/**
 * Returns active gallery images
 * for a public event by slug.
 */
export async function getPublicEventImages(
  slug
) {
  const result =
    await GET_PUBLIC_EVENT_IMAGES(
      slug
    );

  return {
    data: result.recordset.map(
      (row) => ({
        url: row.url,

        altText:
          row.altText ?? null,

        mimeType:
          row.mimeType ?? null,

        width:
          row.width == null
            ? null
            : Number(row.width),

        height:
          row.height == null
            ? null
            : Number(row.height),
      })
    ),
  };
}
/**
 * Returns events for the administrative
 * BackOffice.
 */
export async function listAdminEvents() {
  const result =
    await LIST_ADMIN_EVENTS();

 const items =
  result.recordset.map(
    (row) => ({
      id: String(row.id),

      slug:
        row.slug ?? null,

      name:
        row.name,

      venue: {
        id:
          row.venueId
            ? String(row.venueId)
            : null,

        name:
          row.venueName ?? null,

        isPublished:
          Boolean(row.venueIsPublished),

        localityCount:
          Number(
            row.venueLocalityCount ?? 0
          ),
      },

      currencyId:
        row.currencyId,

      eventStatusId:
        row.eventStatusId,

      status: {
        code:
          row.statusCode,

        name:
          row.statusName,
      },

      startsAt:
        row.startsAt ?? null,

      endsAt:
        row.endsAt ?? null,

      totalCapacity:
        Number(
          row.totalCapacity ?? 0
        ),

      totalSeats:
        Number(
          row.totalSeats ?? 0
        ),

      capacityOverride:
        row.capacityOverride !== null &&
        row.capacityOverride !== undefined
          ? Number(
              row.capacityOverride
            )
          : null,

      capacity:
        Number(
          row.capacity ?? 0
        ),

      soldTickets:
        Number(
          row.soldTickets ?? 0
        ),

      coverImage: {
        url:
          row.coverImageUrl ??
          null,

        altText:
          row.coverImageAlt ??
          row.name,
      },

      createdAt:
        row.createdAt,

      updatedAt:
        row.updatedAt,
    })
  );

  return {
    items,
    total: items.length,
  };
}
/* =========================================================
 * ADMIN EVENT DETAIL / UPDATE
 * ======================================================= */

/**
 * Normalizes one administrative event.
 */
function normalizeAdminEvent(row) {
  if (!row) {
    return null;
  }

  return {
    id:
      String(row.id),

    slug:
      row.slug ?? null,

    name:
      row.name,

    description:
      row.description ?? null,

    venueId:
      row.venueId
        ? String(row.venueId)
        : null,

    venue:
      row.venueId
        ? {
            id:
              String(row.venueId),

            name:
              row.venueName ??
              row.venueNameSnapshot ??
              null,

            slug:
              row.venueSlug ??
              null,
          }
        : null,

    venueNameSnapshot:
      row.venueNameSnapshot ??
      null,

    startsAt:
      row.startsAt ?? null,

    endsAt:
      row.endsAt ?? null,

    doorsOpenAt:
      row.doorsOpenAt ?? null,

    saleStartsAt:
      row.saleStartsAt ?? null,

    saleEndsAt:
      row.saleEndsAt ?? null,

    eventStatusId:
      row.eventStatusId == null
        ? null
        : Number(
            row.eventStatusId
          ),

    status:
      row.statusCode ||
      row.statusName
        ? {
            code:
              row.statusCode ??
              null,

            name:
              row.statusName ??
              null,
          }
        : null,

    currencyId:
      row.currencyId == null
        ? null
        : Number(
            row.currencyId
          ),

    currency:
      row.currencyId == null
        ? null
        : {
            id:
              Number(
                row.currencyId
              ),

            code:
              row.currencyCode ??
              null,

            symbol:
              row.currencySymbol ??
              null,

            name:
              row.currencyName ??
              null,
          },

    sectionsJson:
      row.sectionsJson ??
      null,

    decorationsJson:
      row.decorationsJson ??
      null,

    totalCapacity:
      row.totalCapacity == null
        ? null
        : Number(
            row.totalCapacity
          ),

    totalSeats:
      row.totalSeats == null
        ? null
        : Number(
            row.totalSeats
          ),

    capacityOverride:
      row.capacityOverride == null
        ? null
        : Number(
            row.capacityOverride
          ),

    promoterId:
      row.promoterId
        ? String(row.promoterId)
        : null,

    promoter:
      row.promoterId
        ? {
            id:
              String(
                row.promoterId
              ),

            name:
              row.promoterName ??
              null,

            slug:
              row.promoterSlug ??
              null,
          }
        : null,

    categoryId:
      row.categoryId == null
        ? null
        : Number(
            row.categoryId
          ),

    category:
      row.categoryId == null
        ? null
        : {
            id:
              Number(
                row.categoryId
              ),

            code:
              row.categoryCode ??
              null,

            name:
              row.categoryName ??
              null,
          },

    city:
      row.city ?? null,

    addressLine:
      row.addressLine ?? null,

    coverImageUrl:
      row.coverImageUrl ??
      null,

    inCatalog:
      Boolean(
        row.inCatalog
      ),

    tagline:
      row.tagline ?? null,

    tagsJson:
      row.tagsJson ?? null,

    tags:
      parseJsonArray(
        row.tagsJson
      ),

    minPriceCents:
      row.minPriceCents == null
        ? null
        : Number(
            row.minPriceCents
          ),

    maxPriceCents:
      row.maxPriceCents == null
        ? null
        : Number(
            row.maxPriceCents
          ),

    viewersCount:
      row.viewersCount == null
        ? 0
        : Number(
            row.viewersCount
          ),

    version:
      row.version == null
        ? null
        : Number(
            row.version
          ),

    createdAt:
      row.createdAt ??
      null,

    updatedAt:
      row.updatedAt ??
      null,
  };
}


/**
 * Returns one administrative event
 * by its UUID.
 */
export async function getAdminEventById(
  eventId
) {
  const result =
    await GET_ADMIN_EVENT_BY_ID(
      eventId
    );

  if (
    !result.recordset.length
  ) {
    throw createHttpError(
      'Event not found',
      404,
      'EVENT_NOT_FOUND'
    );
  }

  return normalizeAdminEvent(
    result.recordset[0]
  );
}
/* =========================================================
 * EVENT STATUS RULES
 * ======================================================= */

const EVENT_STATUS = {
  DRAFT: 1,
  ON_SALE: 2,
  SOLD_OUT: 3,
  POSTPONED: 4,
  CANCELLED: 5,
  FINISHED: 6,
};

/*
 * Reglas permitidas para el BackOffice.
 *
 * - draft:
 *   puede pasar a venta, pospuesto,
 *   cancelado o finalizado.
 *
 * - on_sale:
 *   puede pasar a agotado, pospuesto,
 *   cancelado o finalizado.
 *
 * - sold_out:
 *   puede volver a venta, posponerse,
 *   cancelarse o finalizarse.
 *
 * - postponed:
 *   puede volver a borrador, venta,
 *   cancelarse o finalizarse.
 *
 * - cancelled / finished:
 *   estados terminales.
 */
const ALLOWED_STATUS_TRANSITIONS = {
  [EVENT_STATUS.DRAFT]: [
    EVENT_STATUS.DRAFT,
    EVENT_STATUS.ON_SALE,
    EVENT_STATUS.POSTPONED,
    EVENT_STATUS.CANCELLED,
    EVENT_STATUS.FINISHED,
  ],

  [EVENT_STATUS.ON_SALE]: [
    EVENT_STATUS.ON_SALE,
    EVENT_STATUS.SOLD_OUT,
    EVENT_STATUS.POSTPONED,
    EVENT_STATUS.CANCELLED,
    EVENT_STATUS.FINISHED,
  ],

  [EVENT_STATUS.SOLD_OUT]: [
    EVENT_STATUS.SOLD_OUT,
    EVENT_STATUS.ON_SALE,
    EVENT_STATUS.POSTPONED,
    EVENT_STATUS.CANCELLED,
    EVENT_STATUS.FINISHED,
  ],

  [EVENT_STATUS.POSTPONED]: [
    EVENT_STATUS.POSTPONED,
    EVENT_STATUS.DRAFT,
    EVENT_STATUS.ON_SALE,
    EVENT_STATUS.CANCELLED,
    EVENT_STATUS.FINISHED,
  ],

  [EVENT_STATUS.CANCELLED]: [
    EVENT_STATUS.CANCELLED,
  ],

  [EVENT_STATUS.FINISHED]: [
    EVENT_STATUS.FINISHED,
  ],
};

function validateEventStatusTransition({
  currentStatusId,
  nextStatusId,
  startsAt,
  endsAt,
}) {
  if (
    nextStatusId === undefined ||
    nextStatusId === null
  ) {
    return;
  }

  const current =
    Number(currentStatusId);

  const next =
    Number(nextStatusId);

  /* =======================================================
   * VALID STATUS IDS
   * ===================================================== */

  const validStatusIds =
    Object.values(
      EVENT_STATUS
    );

  if (
    !validStatusIds.includes(
      current
    )
  ) {
    throw createHttpError(
      'Current event status is invalid',
      409,
      'INVALID_CURRENT_EVENT_STATUS',
      {
        currentStatusId:
          current,
      }
    );
  }

  if (
    !validStatusIds.includes(
      next
    )
  ) {
    throw createHttpError(
      'Requested event status is invalid',
      422,
      'INVALID_REQUESTED_EVENT_STATUS',
      {
        requestedStatusId:
          next,
      }
    );
  }

  /* =======================================================
   * TRANSITION
   * ===================================================== */

  const allowed =
    ALLOWED_STATUS_TRANSITIONS[
      current
    ] ?? [];

  if (
    !allowed.includes(
      next
    )
  ) {
    throw createHttpError(
      'Invalid event status transition',
      409,
      'INVALID_EVENT_STATUS_TRANSITION',
      {
        currentStatusId:
          current,

        requestedStatusId:
          next,
      }
    );
  }

  /*
   * Si mantiene el mismo estado,
   * no se requiere otra validación.
   */
  if (
    current === next
  ) {
    return;
  }

  /* =======================================================
   * FINISHED
   * ======================================================= */

  if (
    next ===
    EVENT_STATUS.FINISHED
  ) {
    const referenceDate =
      endsAt ??
      startsAt;

    if (!referenceDate) {
      throw createHttpError(
        'Event cannot be finished without a valid event date',
        409,
        'EVENT_FINISH_DATE_REQUIRED'
      );
    }

    const eventDate =
      new Date(
        referenceDate
      );

    if (
      Number.isNaN(
        eventDate.getTime()
      )
    ) {
      throw createHttpError(
        'Event has an invalid date',
        409,
        'INVALID_EVENT_DATE'
      );
    }

    const now =
      new Date();

    if (
      eventDate.getTime() >
      now.getTime()
    ) {
      throw createHttpError(
        'A future event cannot be marked as finished',
        409,
        'EVENT_CANNOT_FINISH_IN_FUTURE',
        {
          eventDate:
            eventDate.toISOString(),

          now:
            now.toISOString(),
        }
      );
    }
  }

  /* =======================================================
   * ON SALE
   * ======================================================= */

  if (
    next ===
    EVENT_STATUS.ON_SALE
  ) {
    const referenceDate =
      endsAt ??
      startsAt;

    if (referenceDate) {
      const eventDate =
        new Date(
          referenceDate
        );

      if (
        !Number.isNaN(
          eventDate.getTime()
        ) &&
        eventDate.getTime() <
          Date.now()
      ) {
        throw createHttpError(
          'A past event cannot be placed on sale',
          409,
          'PAST_EVENT_CANNOT_BE_ON_SALE'
        );
      }
    }
  }

  /* =======================================================
   * SOLD OUT
   * ======================================================= */

  if (
    next ===
    EVENT_STATUS.SOLD_OUT
  ) {
    const referenceDate =
      endsAt ??
      startsAt;

    if (referenceDate) {
      const eventDate =
        new Date(
          referenceDate
        );

      if (
        !Number.isNaN(
          eventDate.getTime()
        ) &&
        eventDate.getTime() <
          Date.now()
      ) {
        throw createHttpError(
          'A past event cannot be marked as sold out',
          409,
          'PAST_EVENT_CANNOT_BE_SOLD_OUT'
        );
      }
    }
  }
}

/**
 * Updates the main information
 * of an administrative event.
 *
 * This operation DOES NOT modify:
 *
 * - EventImages
 * - Localities
 * - Tiers
 * - TierLocalities
 */
export async function updateAdminEvent(
  eventId,
  body,
  req = null
) {
  /* =======================================================
   * CURRENT EVENT
   * ===================================================== */

  const currentResult =
    await GET_ADMIN_EVENT_BY_ID(
      eventId
    );

  if (
    !currentResult.recordset.length
  ) {
    throw createHttpError(
      'Event not found',
      404,
      'EVENT_NOT_FOUND'
    );
  }

  const current =
    currentResult.recordset[0];

  /* =======================================================
   * EFFECTIVE DATES
   * =======================================================
   *
   * Si el body trae una fecha nueva,
   * usamos esa.
   *
   * Si no la trae, conservamos la
   * existente para validar el estado.
   */

  const effectiveStartsAt =
    body.startsAt !== undefined
      ? body.startsAt
      : current.startsAt;

  const effectiveEndsAt =
    body.endsAt !== undefined
      ? body.endsAt
      : current.endsAt;

  /* =======================================================
   * STATUS TRANSITION VALIDATION
   * ======================================================= */

  validateEventStatusTransition({
    currentStatusId:
      current.eventStatusId,

    nextStatusId:
      body.eventStatusId,

    startsAt:
      effectiveStartsAt,

    endsAt:
      effectiveEndsAt,
  });

  /* =======================================================
   * VENUE PROTECTION
   * =======================================================
   *
   * El venue no se puede cambiar desde
   * este editor porque las localidades
   * pertenecen al venue y los tiers
   * pueden estar relacionados con ellas.
   */

  if (
    body.venueId !== undefined &&
    String(
      body.venueId
    ).toLowerCase() !==
      String(
        current.venueId
      ).toLowerCase()
  ) {
    throw createHttpError(
      'Venue cannot be changed from the event editor',
      409,
      'EVENT_VENUE_CHANGE_NOT_ALLOWED',
      {
        currentVenueId:
          current.venueId
            ? String(
                current.venueId
              )
            : null,

        requestedVenueId:
          body.venueId,
      }
    );
  }

  /* =======================================================
   * AUDIT USER
   * ===================================================== */

  const updatedById =
    req?.user?.id ??
    null;

  /* =======================================================
   * PAYLOAD
   * =======================================================
   *
   * Solo agregamos campos que realmente
   * llegaron en req.body.
   *
   * undefined:
   *   no modificar
   *
   * null:
   *   limpiar el campo si acepta NULL
   */

  const payload = {
    eventId,
    updatedById,
  };

  /* =======================================================
   * VENUE
   * ===================================================== */

  if (
    body.venueId !== undefined
  ) {
    payload.venueId =
      body.venueId;
  }

  if (
    body.venueNameSnapshot !==
    undefined
  ) {
    payload.venueNameSnapshot =
      body.venueNameSnapshot;
  }

  /* =======================================================
   * GENERAL
   * ===================================================== */

  if (
    body.slug !== undefined
  ) {
    payload.slug =
      body.slug;
  }

  if (
    body.name !== undefined
  ) {
    payload.name =
      body.name;
  }

  if (
    body.description !==
    undefined
  ) {
    payload.description =
      body.description;
  }

  if (
    body.tagline !== undefined
  ) {
    payload.tagline =
      body.tagline;
  }

  if (
    body.coverImageUrl !==
    undefined
  ) {
    payload.coverImageUrl =
      body.coverImageUrl;
  }

  if (
    body.inCatalog !==
    undefined
  ) {
    payload.inCatalog =
      body.inCatalog;
  }

  /* =======================================================
   * DATES
   * ===================================================== */

  if (
    body.startsAt !== undefined
  ) {
    payload.startsAt =
      body.startsAt === null
        ? null
        : new Date(
            body.startsAt
          );
  }

  if (
    body.endsAt !== undefined
  ) {
    payload.endsAt =
      body.endsAt === null
        ? null
        : new Date(
            body.endsAt
          );
  }

  if (
    body.doorsOpenAt !==
    undefined
  ) {
    payload.doorsOpenAt =
      body.doorsOpenAt === null
        ? null
        : new Date(
            body.doorsOpenAt
          );
  }

  if (
    body.saleStartsAt !==
    undefined
  ) {
    payload.saleStartsAt =
      body.saleStartsAt === null
        ? null
        : new Date(
            body.saleStartsAt
          );
  }

  if (
    body.saleEndsAt !==
    undefined
  ) {
    payload.saleEndsAt =
      body.saleEndsAt === null
        ? null
        : new Date(
            body.saleEndsAt
          );
  }

  /* =======================================================
   * STATUS
   * ===================================================== */

  if (
    body.eventStatusId !==
    undefined
  ) {
    payload.eventStatusId =
      Number(
        body.eventStatusId
      );
  }

  /* =======================================================
   * CURRENCY
   * ===================================================== */

  if (
    body.currencyId !==
    undefined
  ) {
    payload.currencyId =
      Number(
        body.currencyId
      );
  }

  /* =======================================================
   * PROMOTER
   * ===================================================== */

  if (
    body.promoterId !==
    undefined
  ) {
    payload.promoterId =
      body.promoterId;
  }

  /* =======================================================
   * CATEGORY
   * ===================================================== */

  if (
    body.categoryId !==
    undefined
  ) {
    payload.categoryId =
      body.categoryId === null
        ? null
        : Number(
            body.categoryId
          );
  }

  /* =======================================================
   * LOCATION SNAPSHOT
   * ===================================================== */

  if (
    body.city !== undefined
  ) {
    payload.city =
      body.city;
  }

  if (
    body.addressLine !==
    undefined
  ) {
    payload.addressLine =
      body.addressLine;
  }

  /* =======================================================
   * CAPACITY
   * ===================================================== */

  if (
    body.totalCapacity !==
    undefined
  ) {
    payload.totalCapacity =
      Number(
        body.totalCapacity
      );
  }

  if (
    body.totalSeats !==
    undefined
  ) {
    payload.totalSeats =
      Number(
        body.totalSeats
      );
  }

  if (
    body.capacityOverride !==
    undefined
  ) {
    payload.capacityOverride =
      body.capacityOverride ===
      null
        ? null
        : Number(
            body.capacityOverride
          );
  }

  /* =======================================================
   * PRICES
   * ===================================================== */

  if (
    body.minPriceCents !==
    undefined
  ) {
    payload.minPriceCents =
      body.minPriceCents ===
      null
        ? null
        : Number(
            body.minPriceCents
          );
  }

  if (
    body.maxPriceCents !==
    undefined
  ) {
    payload.maxPriceCents =
      body.maxPriceCents ===
      null
        ? null
        : Number(
            body.maxPriceCents
          );
  }

  /* =======================================================
   * JSON
   * ===================================================== */

  if (
    body.sectionsJson !==
    undefined
  ) {
    payload.sectionsJson =
      body.sectionsJson;
  }

  if (
    body.decorationsJson !==
    undefined
  ) {
    payload.decorationsJson =
      body.decorationsJson;
  }

  if (
    body.tagsJson !== undefined
  ) {
    payload.tagsJson =
      body.tagsJson;
  }

  /* =======================================================
   * VIEWERS
   * ===================================================== */

  if (
    body.viewersCount !==
    undefined
  ) {
    payload.viewersCount =
      Number(
        body.viewersCount
      );
  }

  /* =======================================================
   * UPDATE
   * ===================================================== */

  try {
    const result =
      await UPDATE_ADMIN_EVENT(
        payload
      );

    if (
      !result.recordset.length
    ) {
      throw createHttpError(
        'Event not found',
        404,
        'EVENT_NOT_FOUND'
      );
    }

    /* =====================================================
     * REFRESH FULL EVENT
     * =====================================================
     *
     * Volvemos a consultar para devolver
     * status, venue, promoter, currency,
     * category, etc.
     */

    const updatedResult =
      await GET_ADMIN_EVENT_BY_ID(
        eventId
      );

    if (
      !updatedResult.recordset.length
    ) {
      throw createHttpError(
        'Event not found',
        404,
        'EVENT_NOT_FOUND'
      );
    }

    return normalizeAdminEvent(
      updatedResult.recordset[0]
    );
  } catch (error) {
    /* =====================================================
     * OUR HTTP ERRORS
     * =====================================================
     *
     * Si ya es uno de nuestros errores
     * de negocio, se conserva tal cual.
     */

    if (
      error.status &&
      error.code
    ) {
      throw error;
    }

    /* =====================================================
     * UNIQUE CONSTRAINT
     * ===================================================== */

    if (
      error.number === 2627 ||
      error.number === 2601
    ) {
      throw createHttpError(
        'An event with this slug already exists',
        409,
        'EVENT_SLUG_CONFLICT'
      );
    }

    /* =====================================================
     * FOREIGN KEY
     * ===================================================== */

    if (
      error.number === 547
    ) {
      throw createHttpError(
        'Invalid event reference',
        422,
        'INVALID_EVENT_REFERENCE'
      );
    }

    throw error;
  }
}
/**
 * Returns administrative tiers
 * for a specific event.
 */
export async function getAdminEventTiers(
  eventId
) {
  const [
    tiersResult,
    tierLocalitiesResult,
    inventoryResult,
  ] = await Promise.all([
    GET_EVENT_TIERS(eventId),
    GET_EVENT_TIER_LOCALITIES(
      eventId
    ),
    GET_EVENT_INVENTORY(
      eventId
    ),
  ]);

  const localityMap =
    new Map();

  for (
    const row of
    tierLocalitiesResult.recordset
  ) {
    const tierId =
      String(row.tierId);

    if (
      !localityMap.has(
        tierId
      )
    ) {
      localityMap.set(
        tierId,
        []
      );
    }

    localityMap
      .get(tierId)
      .push({
        localityId:
          String(
            row.localityId
          ),

        priceOverrideCents:
          row.priceOverrideCents ==
          null
            ? null
            : Number(
                row.priceOverrideCents
              ),
      });
  }

  const inventoryMap =
    new Map();

  for (
    const row of
    inventoryResult.recordset
  ) {
    inventoryMap.set(
      String(
        row.tierId
      ),
      Number(
        row.consumedQuantity ??
          0
      )
    );
  }

  const items =
    tiersResult.recordset.map(
      (row) => {
        const id =
          String(
            row.tierId
          );

        const totalQuantity =
          Number(
            row.tierTotalQuantity ??
              0
          );

        const consumed =
          inventoryMap.get(
            id
          ) ?? 0;

        return {
          id,

          code:
            row.tierCode,

          name:
            row.tierName,

          description:
            row.tierDescription ??
            null,

          tagline:
            row.tierTagline ??
            null,

          priceCents:
            Number(
              row.tierPriceCents ??
                0
            ),

          serviceFeeType:
            row.tierServiceFeeType ??
            'fixed',

          serviceFeeValue:
            row.tierServiceFeeValue == null
              ? 0
              : Number(
                  row.tierServiceFeeValue
                ),


          totalQuantity,

          consumedQuantity:
            consumed,

          availableQuantity:
            Math.max(
              totalQuantity -
                consumed,
              0
            ),

          maxPerOrder:
            row.tierMaxPerOrder ==
            null
              ? null
              : Number(
                  row.tierMaxPerOrder
                ),

          displayOrder:
            Number(
              row.tierDisplayOrder ??
                0
            ),

          color:
            row.tierColor ??
            null,

          localities:
            localityMap.get(
              id
            ) ?? [],
        };
      }
    );

  return {
    items,
    total:
      items.length,
  };
}

/**
 * Returns administrative localities
 * for a venue.
 */
export async function getAdminEventLocalities(
  venueId
) {
  const [
    localitiesResult,
    seatsResult,
  ] = await Promise.all([
    GET_EVENT_LOCALITIES(
      venueId
    ),
    GET_EVENT_SEATS(
      venueId
    ),
  ]);

  const seatsByLocality =
    new Map();

  for (
    const row of
    seatsResult.recordset
  ) {
    const localityId =
      String(
        row.localityId
      );

    if (
      !seatsByLocality.has(
        localityId
      )
    ) {
      seatsByLocality.set(
        localityId,
        []
      );
    }

    seatsByLocality
      .get(localityId)
      .push({
        id:
          String(
            row.seatId
          ),

        label:
          row.seatLabel,

        x:
          row.positionX ==
          null
            ? null
            : Number(
                row.positionX
              ),

        y:
          row.positionY ==
          null
            ? null
            : Number(
                row.positionY
              ),

        status:
          row.seatStatus,
      });
  }

  const items =
    localitiesResult.recordset.map(
      (row) => {
        const id =
          String(
            row.localityId
          );

        return {
          id,

          name:
            row.localityName,

          description:
            row.localityDescription ??
            null,

          color:
            row.localityColor ??
            null,

          defaultPriceCents:
            row.defaultPriceCents ==
            null
              ? null
              : Number(
                  row.defaultPriceCents
                ),

          capacity:
            row.localityCapacity ==
            null
              ? null
              : Number(
                  row.localityCapacity
                ),

          polygon:
            parseJsonArray(
              row.polygonJson
            ),

          rounded:
            Boolean(
              row.localityRounded
            ),

          roundedRadius:
            row.roundedRadius ==
            null
              ? null
              : Number(
                  row.roundedRadius
                ),

          fillStyle:
            row.fillStyle ??
            null,

          sortOrder:
            Number(
              row.localitySortOrder ??
                0
            ),

          sectionType: {
            id:
              row.sectionTypeId,

            code:
              row.sectionTypeCode,

            name:
              row.sectionTypeName,
          },

          seats:
            seatsByLocality.get(
              id
            ) ?? [],
        };
      }
    );

  return {
    items,
    total:
      items.length,
  };
}
/**
 * Returns active images
 * for an administrative event.
 */
export async function getAdminEventImages(
  eventId
) {
  const result =
    await GET_ADMIN_EVENT_IMAGES(
      eventId
    );

  const items =
    result.recordset.map(
      (row) => ({
        id:
          String(row.id),

        kind:
          row.kind,

        url:
          row.url,

        altText:
          row.altText ??
          null,

        mimeType:
          row.mimeType ??
          null,

        width:
          row.width == null
            ? null
            : Number(
                row.width
              ),

        height:
          row.height == null
            ? null
            : Number(
                row.height
              ),

        sortOrder:
          Number(
            row.sortOrder ??
              0
          ),
      })
    );

  return {
    items,
    total:
      items.length,
  };
}

/**
 * Maps a GET_EVENT_BY_ID row into the
 * full administrative event shape used
 * both to merge PUT payloads and as the
 * response body.
 */
function mapAdminEventById(row) {
  return {
    id: String(row.id),
    venueId: String(row.venueId),
    slug: row.slug,
    name: row.name,
    description: row.description ?? null,
    startsAt: row.startsAt,
    endsAt: row.endsAt ?? null,
    doorsOpenAt: row.doorsOpenAt ?? null,
    saleStartsAt: row.saleStartsAt ?? null,
    saleEndsAt: row.saleEndsAt ?? null,
    eventStatusId: row.eventStatusId,
    currencyId: row.currencyId,
    sectionsJson: row.sectionsJson ?? null,
    decorationsJson: row.decorationsJson ?? null,
    totalCapacity: Number(row.totalCapacity ?? 0),
    totalSeats: Number(row.totalSeats ?? 0),
    capacityOverride:
      row.capacityOverride == null
        ? null
        : Number(row.capacityOverride),
    venueNameSnapshot: row.venueNameSnapshot,
    promoterId:
      row.promoterId
        ? String(row.promoterId)
        : null,
    categoryId: row.categoryId ?? null,
    city: row.city ?? null,
    addressLine: row.addressLine ?? null,
    coverImageUrl: row.coverImageUrl ?? null,
    inCatalog: Boolean(row.inCatalog),
    tagline: row.tagline ?? null,
    tagsJson: row.tagsJson ?? null,
    minPriceCents:
      row.minPriceCents == null
        ? null
        : Number(row.minPriceCents),
    maxPriceCents:
      row.maxPriceCents == null
        ? null
        : Number(row.maxPriceCents),
    viewersCount: Number(row.viewersCount ?? 0),
    version: Number(row.version),
    status: {
      code: row.statusCode,
      name: row.statusName,
    },
  };
}

/**
 * Returns a single administrative event by ID.
 */
export async function getEventById(eventId) {
  const result = await GET_EVENT_BY_ID(eventId);

  if (!result.recordset.length) {
    throw createHttpError(
      'Event not found',
      404,
      'NOT_FOUND'
    );
  }

  return mapAdminEventById(
    result.recordset[0]
  );
}

/**
 * Returns an administrative event
 * from the BackOffice list.
 */
async function getAdminEventOrFail(
  eventId
) {
  const result =
    await listAdminEvents();

  const event =
    result.items.find(
      (item) =>
        String(
          item.id
        ).toLowerCase() ===
        String(
          eventId
        ).toLowerCase()
    );

  if (!event) {
    throw createHttpError(
      'Event not found',
      404,
      'EVENT_NOT_FOUND'
    );
  }

  if (!event.venue?.id) {
    throw createHttpError(
      'Event venue not found',
      404,
      'EVENT_VENUE_NOT_FOUND'
    );
  }

  return event;
}
/**
 * Normalizes an administrative event image row.
 */
function normalizeAdminEventImage(row) {
  if (!row) {
    return null;
  }

  return {
    id:
      String(row.id),

    eventId:
      row.eventId
        ? String(row.eventId)
        : null,

    kind:
      row.kind,

    url:
      row.url,

    altText:
      row.altText ??
      null,

    caption:
      row.caption ??
      null,

    mimeType:
      row.mimeType ??
      null,

    width:
      row.width == null
        ? null
        : Number(
            row.width
          ),

    height:
      row.height == null
        ? null
        : Number(
            row.height
          ),

    sortOrder:
      Number(
        row.sortOrder ??
          0
      ),

    isActive:
      row.isActive == null
        ? true
        : Boolean(
            row.isActive
          ),

    version:
      row.version == null
        ? null
        : Number(
            row.version
          ),

    createdAt:
      row.createdAt ??
      null,

    updatedAt:
      row.updatedAt ??
      null,
  };
}


/**
 * Creates an administrative image
 * for an event.
 */
export async function createAdminEventImage(
  eventId,
  body
) {
  const imageId =
    crypto.randomUUID();

  const kind =
    String(
      body.kind ??
        'gallery'
    )
      .trim()
      .toLowerCase();

  /*
   * Only allow administrative image
   * types supported by the current API.
   */
  if (
    ![
      'cover',
      'gallery',
    ].includes(kind)
  ) {
    throw createHttpError(
      'Invalid image kind',
      422,
      'INVALID_IMAGE_KIND',
      {
        allowedKinds: [
          'cover',
          'gallery',
        ],
      }
    );
  }

  const url =
    String(
      body.url ??
        ''
    ).trim();

  if (!url) {
    throw createHttpError(
      'Image URL is required',
      422,
      'IMAGE_URL_REQUIRED'
    );
  }

  /*
   * If this image becomes the cover,
   * deactivate the previous cover first.
   */
  if (
    kind === 'cover'
  ) {
    await DEACTIVATE_ADMIN_EVENT_COVER(
      eventId
    );
  }

  try {
    const result =
      await INSERT_ADMIN_EVENT_IMAGE({
        imageId,
        eventId,

        kind,

        url,

        altText:
          body.altText ??
          null,

        caption:
          body.caption ??
          null,

        mimeType:
          body.mimeType ??
          null,

        width:
          body.width ??
          null,

        height:
          body.height ??
          null,

        sortOrder:
          body.sortOrder ??
          0,
      });

    if (
      !result.recordset.length
    ) {
      throw createHttpError(
        'Could not create event image',
        500,
        'EVENT_IMAGE_CREATE_FAILED'
      );
    }

    return normalizeAdminEventImage(
      result.recordset[0]
    );
  } catch (error) {
    /*
     * SQL Server foreign-key violation.
     * Most likely an invalid EventId.
     */
    if (
      error.number ===
      547
    ) {
      throw createHttpError(
        'Event not found',
        404,
        'EVENT_NOT_FOUND'
      );
    }

    throw error;
  }
}


/**
 * Updates an administrative image
 * for an event.
 */
export async function updateAdminEventImage(
  eventId,
  imageId,
  body
) {
  const currentResult =
    await GET_ADMIN_EVENT_IMAGE_BY_ID(
      eventId,
      imageId
    );

  if (
    !currentResult.recordset.length
  ) {
    throw createHttpError(
      'Event image not found',
      404,
      'EVENT_IMAGE_NOT_FOUND'
    );
  }

  const current =
    currentResult.recordset[0];

  const kind =
    String(
      body.kind ??
        current.kind
    )
      .trim()
      .toLowerCase();

  if (
    ![
      'cover',
      'gallery',
    ].includes(kind)
  ) {
    throw createHttpError(
      'Invalid image kind',
      422,
      'INVALID_IMAGE_KIND',
      {
        allowedKinds: [
          'cover',
          'gallery',
        ],
      }
    );
  }

  const url =
    body.url !==
      undefined
      ? String(
          body.url
        ).trim()
      : current.url;

  if (!url) {
    throw createHttpError(
      'Image URL is required',
      422,
      'IMAGE_URL_REQUIRED'
    );
  }

  /*
   * If the image is promoted to cover,
   * deactivate any other current cover.
   *
   * The image being edited is excluded
   * from that update.
   */
  if (
    kind === 'cover'
  ) {
    await DEACTIVATE_ADMIN_EVENT_COVER(
      eventId,
      imageId
    );
  }

  const result =
    await UPDATE_ADMIN_EVENT_IMAGE({
      eventId,
      imageId,

      kind,

      url,

      altText:
        body.altText !==
        undefined
          ? body.altText
          : current.altText,

      caption:
        body.caption !==
        undefined
          ? body.caption
          : current.caption,

      mimeType:
        body.mimeType !==
        undefined
          ? body.mimeType
          : current.mimeType,

      width:
        body.width !==
        undefined
          ? body.width
          : current.width,

      height:
        body.height !==
        undefined
          ? body.height
          : current.height,

      sortOrder:
        body.sortOrder !==
        undefined
          ? body.sortOrder
          : current.sortOrder,
    });

  if (
    !result.recordset.length
  ) {
    throw createHttpError(
      'Event image not found',
      404,
      'EVENT_IMAGE_NOT_FOUND'
    );
  }

  return normalizeAdminEventImage(
    result.recordset[0]
  );
}
/**
 * Replaces the complete state of an event.
 *
 * Full-state replace with optimistic concurrency,
 * mirroring Venue.service.updateVenue.
 */
export async function updateEvent({
  eventId,
  body,
  user,
}) {
  const updatedById = user?.id;

  if (!updatedById) {
    throw createHttpError(
      'Authenticated user is required',
      401,
      'UNAUTHORIZED'
    );
  }

  const currentState = await getEventById(eventId);

  const hasOwn = (key) =>
    Object.prototype.hasOwnProperty.call(body, key);

  const toDateOrNull = (value) =>
    value ? new Date(value) : null;

  const mergedBody = {
    venueId: hasOwn('venueId') ? body.venueId : currentState.venueId,
    slug: hasOwn('slug') ? body.slug : currentState.slug,
    name: hasOwn('name') ? body.name : currentState.name,
    description: hasOwn('description') ? (body.description ?? null) : currentState.description,
    startsAt: hasOwn('startsAt') ? new Date(body.startsAt) : currentState.startsAt,
    endsAt: hasOwn('endsAt') ? toDateOrNull(body.endsAt) : currentState.endsAt,
    doorsOpenAt: hasOwn('doorsOpenAt') ? toDateOrNull(body.doorsOpenAt) : currentState.doorsOpenAt,
    saleStartsAt: hasOwn('saleStartsAt') ? toDateOrNull(body.saleStartsAt) : currentState.saleStartsAt,
    saleEndsAt: hasOwn('saleEndsAt') ? toDateOrNull(body.saleEndsAt) : currentState.saleEndsAt,
    eventStatusId: hasOwn('eventStatusId') ? body.eventStatusId : currentState.eventStatusId,
    currencyId: hasOwn('currencyId') ? body.currencyId : currentState.currencyId,
    sectionsJson: hasOwn('sectionsJson') ? (body.sectionsJson ?? null) : currentState.sectionsJson,
    decorationsJson: hasOwn('decorationsJson') ? (body.decorationsJson ?? null) : currentState.decorationsJson,
    totalCapacity: hasOwn('totalCapacity') ? body.totalCapacity : currentState.totalCapacity,
    totalSeats: hasOwn('totalSeats') ? body.totalSeats : currentState.totalSeats,
    capacityOverride: hasOwn('capacityOverride') ? (body.capacityOverride ?? null) : currentState.capacityOverride,
    venueNameSnapshot: hasOwn('venueNameSnapshot') ? body.venueNameSnapshot : currentState.venueNameSnapshot,
    promoterId: hasOwn('promoterId') ? (body.promoterId ?? null) : currentState.promoterId,
    categoryId: hasOwn('categoryId') ? (body.categoryId ?? null) : currentState.categoryId,
    city: hasOwn('city') ? (body.city ?? null) : currentState.city,
    addressLine: hasOwn('addressLine') ? (body.addressLine ?? null) : currentState.addressLine,
    coverImageUrl: hasOwn('coverImageUrl') ? (body.coverImageUrl ?? null) : currentState.coverImageUrl,
    inCatalog: hasOwn('inCatalog') ? body.inCatalog : currentState.inCatalog,
    tagline: hasOwn('tagline') ? (body.tagline ?? null) : currentState.tagline,
    tagsJson: hasOwn('tagsJson') ? (body.tagsJson ?? null) : currentState.tagsJson,
    minPriceCents: hasOwn('minPriceCents') ? (body.minPriceCents ?? null) : currentState.minPriceCents,
    maxPriceCents: hasOwn('maxPriceCents') ? (body.maxPriceCents ?? null) : currentState.maxPriceCents,
    viewersCount: hasOwn('viewersCount') ? body.viewersCount : currentState.viewersCount,
    version: hasOwn('version') ? body.version : currentState.version,
  };

  if (
    mergedBody.endsAt &&
    mergedBody.endsAt <= mergedBody.startsAt
  ) {
    throw createHttpError(
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      { endsAt: ['endsAt must be greater than startsAt'] }
    );
  }

  if (
    mergedBody.saleEndsAt &&
    mergedBody.saleStartsAt &&
    mergedBody.saleEndsAt <= mergedBody.saleStartsAt
  ) {
    throw createHttpError(
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      { saleEndsAt: ['saleEndsAt must be greater than saleStartsAt'] }
    );
  }

  if (
    mergedBody.minPriceCents != null &&
    mergedBody.maxPriceCents != null &&
    mergedBody.maxPriceCents < mergedBody.minPriceCents
  ) {
    throw createHttpError(
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      { maxPriceCents: ['maxPriceCents must be greater than or equal to minPriceCents'] }
    );
  }

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted = true;

    const currentEventResult =
      await GET_EVENT_FOR_UPDATE(transaction, eventId);

    if (!currentEventResult.recordset.length) {
      throw createHttpError('Event not found', 404, 'NOT_FOUND');
    }

    const currentVersion = Number(
      currentEventResult.recordset[0].Version
    );

    const receivedVersion = Number(mergedBody.version);

    if (currentVersion !== receivedVersion) {
      throw createHttpError(
        'Event version does not match the current version',
        409,
        'VERSION_CONFLICT',
        { currentVersion, receivedVersion }
      );
    }

    const updateResult = await UPDATE_EVENT(transaction, {
      eventId,
      venueId: mergedBody.venueId,
      slug: mergedBody.slug,
      name: mergedBody.name,
      description: mergedBody.description,
      startsAt: mergedBody.startsAt,
      endsAt: mergedBody.endsAt,
      doorsOpenAt: mergedBody.doorsOpenAt,
      saleStartsAt: mergedBody.saleStartsAt,
      saleEndsAt: mergedBody.saleEndsAt,
      eventStatusId: mergedBody.eventStatusId,
      currencyId: mergedBody.currencyId,
      sectionsJson: mergedBody.sectionsJson,
      decorationsJson: mergedBody.decorationsJson,
      totalCapacity: mergedBody.totalCapacity,
      totalSeats: mergedBody.totalSeats,
      capacityOverride: mergedBody.capacityOverride,
      venueNameSnapshot: mergedBody.venueNameSnapshot,
      promoterId: mergedBody.promoterId,
      categoryId: mergedBody.categoryId,
      city: mergedBody.city,
      addressLine: mergedBody.addressLine,
      coverImageUrl: mergedBody.coverImageUrl,
      inCatalog: mergedBody.inCatalog,
      tagline: mergedBody.tagline,
      tagsJson: mergedBody.tagsJson,
      minPriceCents: mergedBody.minPriceCents,
      maxPriceCents: mergedBody.maxPriceCents,
      viewersCount: mergedBody.viewersCount,
      updatedById,
      currentVersion,
    });

    const affectedRows = Number(
      updateResult.recordset[0]?.affectedRows ?? 0
    );

    if (affectedRows !== 1) {
      throw createHttpError(
        'Event version does not match the current version',
        409,
        'VERSION_CONFLICT',
        { currentVersion, receivedVersion }
      );
    }

    await transaction.commit();

    transactionCommitted = true;

    return getEventById(eventId);
  } catch (error) {
    if (transactionStarted && !transactionCommitted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error('Event update rollback failed:', rollbackError);
      }
    }

    if (error.number === 2601 || error.number === 2627) {
      throw createHttpError(
        'An event with this slug already exists',
        409,
        'CONFLICT'
      );
    }

    throw error;
  }
}

/**
 * Publishes an event.
 *
 * Requirements:
 * - Authenticated user.
 * - Event must exist.
 * - Event's venue must be published.
 * - Event must have at least one active tier.
 */
export async function publishEvent({
  eventId,
  user,
}) {
  const publishedById = user?.id;

  if (!publishedById) {
    throw createHttpError(
      'Authenticated user is required',
      401,
      'UNAUTHORIZED'
    );
  }

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted = true;

    const eventResult = await GET_EVENT_FOR_PUBLISH(transaction, eventId);

    if (!eventResult.recordset.length) {
      throw createHttpError('Event not found', 404, 'NOT_FOUND');
    }

    const venueId = eventResult.recordset[0].VenueId;

    const venueResult = await GET_VENUE_PUBLISH_STATUS(transaction, venueId);

    if (
      !venueResult.recordset.length ||
      !venueResult.recordset[0].IsPublished
    ) {
      throw createHttpError(
        'The event venue must be published before the event can go on sale',
        422,
        'EVENT_INVALID_PUBLISH'
      );
    }

    const tiersResult = await COUNT_EVENT_ACTIVE_TIERS(transaction, eventId);
    const tierCount = Number(tiersResult.recordset[0]?.tierCount ?? 0);

    if (tierCount < 1) {
      throw createHttpError(
        'Event must have at least one active tier before publishing',
        422,
        'EVENT_INVALID_PUBLISH'
      );
    }

    const publishResult = await PUBLISH_EVENT(transaction, {
      eventId,
      publishedById,
    });

    const affectedRows = Number(
      publishResult.recordsets?.[0]?.[0]?.affectedRows ?? 0
    );

    if (affectedRows !== 1) {
      throw createHttpError('Event not found', 404, 'NOT_FOUND');
    }

    const publishedEvent = publishResult.recordsets?.[1]?.[0];

    await transaction.commit();

    transactionCommitted = true;

    return {
      eventStatusId: publishedEvent?.eventStatusId,
      status: {
        code: publishedEvent?.statusCode,
        name: publishedEvent?.statusName,
      },
    };
  } catch (error) {
    if (transactionStarted && !transactionCommitted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error('Event publish rollback failed:', rollbackError);
      }
    }

    throw error;
  }
}


/**
 * Soft-deletes an administrative
 * event image.
 */
export async function deleteAdminEventImage(
  eventId,
  imageId
) {
  const currentResult =
    await GET_ADMIN_EVENT_IMAGE_BY_ID(
      eventId,
      imageId
    );

  if (
    !currentResult.recordset.length
  ) {
    throw createHttpError(
      'Event image not found',
      404,
      'EVENT_IMAGE_NOT_FOUND'
    );
  }

  const current =
    currentResult.recordset[0];

  if (
    !Boolean(
      current.isActive
    )
  ) {
    throw createHttpError(
      'Event image not found',
      404,
      'EVENT_IMAGE_NOT_FOUND'
    );
  }

  const result =
    await SOFT_DELETE_ADMIN_EVENT_IMAGE(
      eventId,
      imageId
    );

  if (
    !result.recordset.length
  ) {
    throw createHttpError(
      'Event image not found',
      404,
      'EVENT_IMAGE_NOT_FOUND'
    );
  }

  const deletedImage =
    normalizeAdminEventImage(
      result.recordset[0]
    );

  return {
    id:
      deletedImage.id,

    eventId:
      deletedImage.eventId,

    deleted:
      true,
  };
}
/**
 * Creates an administrative locality
 * for the venue associated with an event.
 */
export async function createAdminEventLocality(
  eventId,
  body
) {
  const event =
    await getAdminEventOrFail(
      eventId
    );

  const venueId =
    event.venue.id;

  const localityId =
    crypto.randomUUID();

  try {
    const result =
      await INSERT_ADMIN_LOCALITY({
        localityId,
        venueId,

        sectionTypeId:
          body.sectionTypeId,

        name:
          body.name,

        description:
          body.description ??
          null,

        color:
          body.color,

        sortOrder:
          body.sortOrder ?? 0,

        defaultPriceCents:
          body.defaultPriceCents ??
          null,

        capacity:
          body.capacity ??
          null,

        polygonJson:
          body.polygonJson ??
          null,

        rounded:
          body.rounded ?? false,

        roundedRadius:
          body.roundedRadius ??
          null,

        fillStyle:
          body.fillStyle ??
          'solid',
      });

    if (
      !result.recordset.length
    ) {
      throw createHttpError(
        'Could not create locality',
        500,
        'LOCALITY_CREATE_FAILED'
      );
    }

    const row =
      result.recordset[0];

    return {
      id:
        String(row.id),

      venueId:
        String(row.venueId),

      sectionTypeId:
        row.sectionTypeId,

      name:
        row.name,

      description:
        row.description ??
        null,

      color:
        row.color,

      sortOrder:
        Number(
          row.sortOrder ?? 0
        ),

      defaultPriceCents:
        row.defaultPriceCents ==
        null
          ? null
          : Number(
              row.defaultPriceCents
            ),

      capacity:
        row.capacity == null
          ? null
          : Number(
              row.capacity
            ),

      polygonJson:
        row.polygonJson ??
        null,

      rounded:
        Boolean(
          row.rounded
        ),

      roundedRadius:
        row.roundedRadius ==
        null
          ? null
          : Number(
              row.roundedRadius
            ),

      fillStyle:
        row.fillStyle,

      version:
        Number(
          row.version
        ),

      createdAt:
        row.createdAt,

      updatedAt:
        row.updatedAt,
    };
  } catch (error) {
    if (
      error.number === 547
    ) {
      throw createHttpError(
        'Invalid venue or section type',
        422,
        'INVALID_LOCALITY_REFERENCE'
      );
    }

    throw error;
  }
}

/**
 * Maps an OUTPUT INSERTED row from dbo.Tiers
 * into the administrative tier response shape.
 */
function mapInsertedTierRow(row, localityIds) {
  return {
    id: String(row.Id),
    eventId: String(row.EventId),
    code: row.Code,
    name: row.Name,
    description: row.Description ?? null,
    tagline: row.Tagline ?? null,
    priceCents: Number(row.PriceCents),

    serviceFeeType:
      row.ServiceFeeType ??
      'fixed',

    serviceFeeValue:
      row.ServiceFeeValue == null
        ? 0
        : Number(
            row.ServiceFeeValue
          ),

    currencyId: row.CurrencyId,
    totalQuantity:
      row.TotalQuantity == null ? null : Number(row.TotalQuantity),
    maxPerOrder:
      row.MaxPerOrder == null ? null : Number(row.MaxPerOrder),
    displayOrder: Number(row.DisplayOrder ?? 0),
    isActive: Boolean(row.IsActive),
    isPublic: Boolean(row.IsPublic),
    color: row.Color ?? null,
    iconSvg: row.IconSvg ?? null,
    localityIds: localityIds.map(String),
  };
}

/**
 * Validates that every locality ID belongs
 * to the given venue.
 */
async function validateTierLocalityIds(
  transaction,
  venueId,
  localityIds
) {
  const localitiesResult =
    await GET_VENUE_LOCALITY_IDS(transaction, venueId);

  const validLocalityIds = new Set(
    localitiesResult.recordset.map((row) =>
      String(row.Id).toLowerCase()
    )
  );

  for (const localityId of localityIds) {
    if (!validLocalityIds.has(String(localityId).toLowerCase())) {
      throw createHttpError(
        'Validation failed',
        400,
        'VALIDATION_ERROR',
        {
          localityIds: [
            `Locality ${localityId} does not belong to this venue`,
          ],
        }
      );
    }
  }
}

/**
 * Updates an administrative locality
 * associated with the event venue.
 */
export async function updateAdminEventLocality(
  eventId,
  localityId,
  body
) {
  const event =
    await getAdminEventOrFail(
      eventId
    );

  const venueId =
    event.venue.id;

  const currentResult =
    await GET_ADMIN_LOCALITY_BY_ID(
      venueId,
      localityId
    );

  if (
    !currentResult.recordset.length
  ) {
    throw createHttpError(
      'Locality not found',
      404,
      'LOCALITY_NOT_FOUND'
    );
  }

  const current =
    currentResult.recordset[0];

  const result =
    await UPDATE_ADMIN_LOCALITY({
      venueId,
      localityId,

      sectionTypeId:
        body.sectionTypeId !==
        undefined
          ? body.sectionTypeId
          : current.sectionTypeId,

      name:
        body.name !==
        undefined
          ? body.name
          : current.name,

      description:
        body.description !==
        undefined
          ? body.description
          : current.description,

      color:
        body.color !==
        undefined
          ? body.color
          : current.color,

      sortOrder:
        body.sortOrder !==
        undefined
          ? body.sortOrder
          : current.sortOrder,

      defaultPriceCents:
        body.defaultPriceCents !==
        undefined
          ? body.defaultPriceCents
          : current.defaultPriceCents,

      capacity:
        body.capacity !==
        undefined
          ? body.capacity
          : current.capacity,

      polygonJson:
        body.polygonJson !==
        undefined
          ? body.polygonJson
          : current.polygonJson,

      rounded:
        body.rounded !==
        undefined
          ? body.rounded
          : current.rounded,

      roundedRadius:
        body.roundedRadius !==
        undefined
          ? body.roundedRadius
          : current.roundedRadius,

      fillStyle:
        body.fillStyle !==
        undefined
          ? body.fillStyle
          : current.fillStyle,
    });

  if (
    !result.recordset.length
  ) {
    throw createHttpError(
      'Locality not found',
      404,
      'LOCALITY_NOT_FOUND'
    );
  }

  const row =
    result.recordset[0];

  return {
    id:
      String(row.id),

    venueId:
      String(row.venueId),

    sectionTypeId:
      row.sectionTypeId,

    name:
      row.name,

    description:
      row.description ??
      null,

    color:
      row.color,

    sortOrder:
      Number(
        row.sortOrder ?? 0
      ),

    defaultPriceCents:
      row.defaultPriceCents ==
      null
        ? null
        : Number(
            row.defaultPriceCents
          ),

    capacity:
      row.capacity == null
        ? null
        : Number(
            row.capacity
          ),

    polygonJson:
      row.polygonJson ??
      null,

    rounded:
      Boolean(
        row.rounded
      ),

    roundedRadius:
      row.roundedRadius ==
      null
        ? null
        : Number(
            row.roundedRadius
          ),

    fillStyle:
      row.fillStyle,

    version:
      Number(
        row.version
      ),

    createdAt:
      row.createdAt,

    updatedAt:
      row.updatedAt,
  };
}


/**
 * Soft-deletes an administrative
 * locality.
 */
export async function deleteAdminEventLocality(
  eventId,
  localityId
) {
  const event =
    await getAdminEventOrFail(
      eventId
    );

  const venueId =
    event.venue.id;

  const currentResult =
    await GET_ADMIN_LOCALITY_BY_ID(
      venueId,
      localityId
    );

  if (
    !currentResult.recordset.length
  ) {
    throw createHttpError(
      'Locality not found',
      404,
      'LOCALITY_NOT_FOUND'
    );
  }

  const result =
    await SOFT_DELETE_ADMIN_LOCALITY(
      venueId,
      localityId
    );

  if (
    !result.recordset.length
  ) {
    throw createHttpError(
      'Locality not found',
      404,
      'LOCALITY_NOT_FOUND'
    );
  }

  return {
    id:
      String(
        result.recordset[0].id
      ),

    venueId:
      String(
        result.recordset[0]
          .venueId
      ),

    deleted:
      true,
  };
}
/**
 * Updates an administrative tier.
 */
/**
 * Creates an administrative tier
 * for an event.
 */
export async function createAdminEventTier(
  eventId,
  body
) {
  await getAdminEventOrFail(
    eventId
  );

  const tierId =
    crypto.randomUUID();

  try {
    const result =
      await INSERT_ADMIN_TIER({
        tierId,
        eventId,

        code:
          body.code,

        name:
          body.name,

        description:
          body.description ??
          null,

        tagline:
          body.tagline ??
          null,

        priceCents:
          body.priceCents,

        serviceFeeType:
          body.serviceFeeType ??
          'fixed',

        serviceFeeValue:
          body.serviceFeeValue ??
          0,


        currencyId:
          body.currencyId,

        totalQuantity:
          body.totalQuantity ??
          null,

        maxPerOrder:
          body.maxPerOrder ?? 10,

        displayOrder:
          body.displayOrder ?? 0,

        isPublic:
          body.isPublic ?? true,

        color:
          body.color ??
          null,

        iconSvg:
          body.iconSvg ??
          null,
      });

    if (
      !result.recordset.length
    ) {
      throw createHttpError(
        'Could not create tier',
        500,
        'TIER_CREATE_FAILED'
      );
    }

    const row =
      result.recordset[0];

    return {
      id:
        String(row.id),

      eventId:
        String(row.eventId),

      code:
        row.code,

      name:
        row.name,

      description:
        row.description ??
        null,

      tagline:
        row.tagline ??
        null,

      priceCents:
        row.priceCents == null
          ? null
          : Number(
              row.priceCents
            ),

      serviceFeeType:
        row.serviceFeeType ??
        'fixed',

      serviceFeeValue:
        row.serviceFeeValue == null
          ? 0
          : Number(
              row.serviceFeeValue
            ),


      currencyId:
        row.currencyId,

      totalQuantity:
        row.totalQuantity == null
          ? null
          : Number(
              row.totalQuantity
            ),

      maxPerOrder:
        row.maxPerOrder == null
          ? null
          : Number(
              row.maxPerOrder
            ),

      displayOrder:
        Number(
          row.displayOrder ?? 0
        ),

      isActive:
        Boolean(
          row.isActive
        ),

      isPublic:
        Boolean(
          row.isPublic
        ),

      color:
        row.color ??
        null,

      iconSvg:
        row.iconSvg ??
        null,

      version:
        Number(
          row.version
        ),

      createdAt:
        row.createdAt,

      updatedAt:
        row.updatedAt,
    };
  } catch (error) {
    /*
     * EventId + Code has a UNIQUE
     * constraint in dbo.Tiers.
     */
    if (
      error.number === 2627 ||
      error.number === 2601
    ) {
      throw createHttpError(
        'A tier with this code already exists for this event',
        409,
        'TIER_CODE_CONFLICT'
      );
    }

    if (
      error.number === 547
    ) {
      throw createHttpError(
        'Invalid event or currency',
        422,
        'INVALID_TIER_REFERENCE'
      );
    }

    throw error;
  }
}
export async function updateAdminEventTier(
  eventId,
  tierId,
  body
) {
  /*
   * Verify that the event exists before
   * operating on its tier.
   */
  await getAdminEventOrFail(
    eventId
  );

  const currentResult =
    await GET_ADMIN_TIER_BY_ID(
      eventId,
      tierId
    );

  if (
    !currentResult.recordset.length
  ) {
    throw createHttpError(
      'Tier not found',
      404,
      'TIER_NOT_FOUND'
    );
  }

  const current =
    currentResult.recordset[0];

  try {
    const result =
      await UPDATE_ADMIN_TIER({
        eventId,
        tierId,

        code:
          body.code !==
          undefined
            ? body.code
            : current.code,

        name:
          body.name !==
          undefined
            ? body.name
            : current.name,

        description:
          body.description !==
          undefined
            ? body.description
            : current.description,

        tagline:
          body.tagline !==
          undefined
            ? body.tagline
            : current.tagline,

        priceCents:
          body.priceCents !==
          undefined
            ? body.priceCents
            : current.priceCents,

        serviceFeeType:
          body.serviceFeeType !==
          undefined
            ? body.serviceFeeType
            : current.serviceFeeType,

        serviceFeeValue:
          body.serviceFeeValue !==
          undefined
            ? body.serviceFeeValue
            : current.serviceFeeValue,


        currencyId:
          body.currencyId !==
          undefined
            ? body.currencyId
            : current.currencyId,

        totalQuantity:
          body.totalQuantity !==
          undefined
            ? body.totalQuantity
            : current.totalQuantity,

        maxPerOrder:
          body.maxPerOrder !==
          undefined
            ? body.maxPerOrder
            : current.maxPerOrder,

        displayOrder:
          body.displayOrder !==
          undefined
            ? body.displayOrder
            : current.displayOrder,

        isPublic:
          body.isPublic !==
          undefined
            ? body.isPublic
            : current.isPublic,

        color:
          body.color !==
          undefined
            ? body.color
            : current.color,

        iconSvg:
          body.iconSvg !==
          undefined
            ? body.iconSvg
            : current.iconSvg,
      });

    if (
      !result.recordset.length
    ) {
      throw createHttpError(
        'Tier not found',
        404,
        'TIER_NOT_FOUND'
      );
    }

    const row =
      result.recordset[0];

    return {
      id:
        String(row.id),

      eventId:
        String(row.eventId),

      code:
        row.code,

      name:
        row.name,

      description:
        row.description ??
        null,

      tagline:
        row.tagline ??
        null,

      priceCents:
        row.priceCents == null
          ? null
          : Number(
              row.priceCents
            ),

      serviceFeeType:
        row.serviceFeeType ??
        'fixed',

      serviceFeeValue:
        row.serviceFeeValue == null
          ? 0
          : Number(
              row.serviceFeeValue
            ),


      currencyId:
        row.currencyId,

      totalQuantity:
        row.totalQuantity == null
          ? null
          : Number(
              row.totalQuantity
            ),

      maxPerOrder:
        row.maxPerOrder == null
          ? null
          : Number(
              row.maxPerOrder
            ),

      displayOrder:
        Number(
          row.displayOrder ?? 0
        ),

      isActive:
        Boolean(
          row.isActive
        ),

      isPublic:
        Boolean(
          row.isPublic
        ),

      color:
        row.color ??
        null,

      iconSvg:
        row.iconSvg ??
        null,

      version:
        Number(
          row.version
        ),

      createdAt:
        row.createdAt,

      updatedAt:
        row.updatedAt,
    };
  } catch (error) {
    /*
     * EventId + Code has a UNIQUE
     * constraint in dbo.Tiers.
     */
    if (
      error.number === 2627 ||
      error.number === 2601
    ) {
      throw createHttpError(
        'A tier with this code already exists for this event',
        409,
        'TIER_CODE_CONFLICT'
      );
    }

    throw error;
  }
}


/**
 * Deactivates an administrative tier.
 */
export async function deleteAdminEventTier(
  eventId,
  tierId
) {
  await getAdminEventOrFail(
    eventId
  );

  const currentResult =
    await GET_ADMIN_TIER_BY_ID(
      eventId,
      tierId
    );

  if (
    !currentResult.recordset.length
  ) {
    throw createHttpError(
      'Tier not found',
      404,
      'TIER_NOT_FOUND'
    );
  }

  const result =
    await SOFT_DELETE_ADMIN_TIER(
      eventId,
      tierId
    );

  if (
    !result.recordset.length
  ) {
    throw createHttpError(
      'Tier not found',
      404,
      'TIER_NOT_FOUND'
    );
  }

  return {
    id:
      String(
        result.recordset[0].id
      ),

    eventId:
      String(
        result.recordset[0]
          .eventId
      ),

    deleted:
      true,
  };
}
/**
 * Replaces locality associations
 * for an administrative tier.
 */
export async function updateAdminTierLocalities(
  eventId,
  tierId,
  body
) {
  const event =
    await getAdminEventOrFail(
      eventId
    );

  /*
   * Validate tier ownership.
   */
  const tierResult =
    await GET_ADMIN_TIER_BY_ID(
      eventId,
      tierId
    );

  if (
    !tierResult.recordset.length
  ) {
    throw createHttpError(
      'Tier not found',
      404,
      'TIER_NOT_FOUND'
    );
  }

  /*
   * Obtain localities belonging
   * to the event venue.
   */
  const localitiesResult =
    await GET_EVENT_LOCALITIES(
      event.venue.id
    );

  const validLocalityIds =
    new Set(
      localitiesResult.recordset.map(
        (row) =>
          String(
            row.localityId
          ).toLowerCase()
      )
    );

  /*
   * Prevent assigning localities
   * from another venue.
   */
  for (
    const relation of
    body.localities
  ) {
    const localityId =
      String(
        relation.localityId
      ).toLowerCase();

    if (
      !validLocalityIds.has(
        localityId
      )
    ) {
      throw createHttpError(
        'Locality does not belong to the event venue',
        422,
        'INVALID_TIER_LOCALITY',
        {
          localityId:
            relation.localityId,
        }
      );
    }
  }

  try {
    const result =
      await REPLACE_ADMIN_TIER_LOCALITIES(
        tierId,
        body.localities
      );

    return {
      tierId:
        String(tierId),

      localities:
        result.recordset.map(
          (row) => ({
            localityId:
              String(
                row.localityId
              ),

            priceOverrideCents:
              row.priceOverrideCents ==
              null
                ? null
                : Number(
                    row.priceOverrideCents
                  ),
          })
        ),
    };
  } catch (error) {
    if (
      error.number === 547
    ) {
      throw createHttpError(
        'Invalid tier or locality',
        422,
        'INVALID_TIER_LOCALITY'
      );
    }

    throw error;
  }
}

/**
 * Creates a new tier for an event, linking it
 * to one or more localities.
 */
export async function createTier({
  eventId,
  body,
  user,
}) {
  const createdById = user?.id;

  if (!createdById) {
    throw createHttpError(
      'Authenticated user is required',
      401,
      'UNAUTHORIZED'
    );
  }

  const tierId = crypto.randomUUID();

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted = true;

    const eventResult = await GET_EVENT_FOR_TIER(transaction, eventId);

    if (!eventResult.recordset.length) {
      throw createHttpError('Event not found', 404, 'NOT_FOUND');
    }

    const venueId = eventResult.recordset[0].VenueId;

    const currencyResult =
      await GET_ACTIVE_CURRENCY_BY_CODE(transaction, body.currencyCode);

    if (!currencyResult.recordset.length) {
      throw createHttpError(
        'Validation failed',
        400,
        'VALIDATION_ERROR',
        { currencyCode: ['Currency does not exist or is inactive'] }
      );
    }

    const currencyId = Number(currencyResult.recordset[0].Id);

    await validateTierLocalityIds(transaction, venueId, body.localityIds);

    const insertResult = await INSERT_TIER(transaction, {
      tierId,
      eventId,
      code: body.code,
      name: body.name,
      description: body.description ?? null,
      tagline: body.tagline ?? null,
      priceCents: body.priceCents,

      serviceFeeType:
        body.serviceFeeType ??
        'fixed',

      serviceFeeValue:
        body.serviceFeeValue ??
        0,

      currencyId,
      totalQuantity: body.totalQuantity ?? null,
      maxPerOrder: body.maxPerOrder ?? null,
      displayOrder: body.displayOrder ?? 0,
      isPublic: body.isPublic ?? true,
      color: body.color ?? null,
      iconSvg: body.iconSvg ?? null,
    });

    for (const localityId of body.localityIds) {
      await INSERT_TIER_LOCALITY(transaction, {
        tierId,
        localityId,
        priceOverrideCents: null,
      });
    }

    await transaction.commit();

    transactionCommitted = true;

    return mapInsertedTierRow(
      insertResult.recordset[0],
      body.localityIds
    );
  } catch (error) {
    if (transactionStarted && !transactionCommitted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error('Tier create rollback failed:', rollbackError);
      }
    }

    if (error.number === 2601 || error.number === 2627) {
      throw createHttpError(
        'A tier with this code already exists for this event',
        409,
        'CONFLICT'
      );
    }

    throw error;
  }
}

/**
 * Replaces a tier and its locality links.
 */
export async function updateTier({
  eventId,
  tierId,
  body,
  user,
}) {
  const updatedById = user?.id;

  if (!updatedById) {
    throw createHttpError(
      'Authenticated user is required',
      401,
      'UNAUTHORIZED'
    );
  }

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted = true;

    const eventResult = await GET_EVENT_FOR_TIER(transaction, eventId);

    if (!eventResult.recordset.length) {
      throw createHttpError('Event not found', 404, 'NOT_FOUND');
    }

    const venueId = eventResult.recordset[0].VenueId;

    const tierResult =
      await GET_TIER_FOR_UPDATE(transaction, { tierId, eventId });

    if (!tierResult.recordset.length) {
      throw createHttpError('Tier not found', 404, 'NOT_FOUND');
    }

    const currencyResult =
      await GET_ACTIVE_CURRENCY_BY_CODE(transaction, body.currencyCode);

    if (!currencyResult.recordset.length) {
      throw createHttpError(
        'Validation failed',
        400,
        'VALIDATION_ERROR',
        { currencyCode: ['Currency does not exist or is inactive'] }
      );
    }

    const currencyId = Number(currencyResult.recordset[0].Id);

    await validateTierLocalityIds(transaction, venueId, body.localityIds);

    const updateData = {
      tierId,
      eventId,
      code: body.code,
      name: body.name,
      description: body.description ?? null,
      tagline: body.tagline ?? null,
      priceCents: body.priceCents,

      serviceFeeType:
        body.serviceFeeType ??
        'fixed',

      serviceFeeValue:
        body.serviceFeeValue ??
        0,

      currencyId,
      totalQuantity: body.totalQuantity ?? null,
      maxPerOrder: body.maxPerOrder ?? null,
      displayOrder: body.displayOrder ?? 0,
      isPublic: body.isPublic ?? true,
      color: body.color ?? null,
      iconSvg: body.iconSvg ?? null,
    };

    const updateResult = await UPDATE_TIER(transaction, updateData);

    const affectedRows = Number(
      updateResult.recordset[0]?.affectedRows ?? 0
    );

    if (affectedRows !== 1) {
      throw createHttpError('Tier not found', 404, 'NOT_FOUND');
    }

    await DELETE_TIER_LOCALITIES(transaction, tierId);

    for (const localityId of body.localityIds) {
      await INSERT_TIER_LOCALITY(transaction, {
        tierId,
        localityId,
        priceOverrideCents: null,
      });
    }

    await transaction.commit();

    transactionCommitted = true;

    return {
      id: tierId,
      eventId,
      code: updateData.code,
      name: updateData.name,
      description: updateData.description,
      tagline: updateData.tagline,
      priceCents: Number(updateData.priceCents),

      serviceFeeType:
        updateData.serviceFeeType,

      serviceFeeValue:
        Number(
          updateData.serviceFeeValue ??
          0
        ),

      currencyId,
      totalQuantity: updateData.totalQuantity,
      maxPerOrder: updateData.maxPerOrder,
      displayOrder: updateData.displayOrder,
      isActive: true,
      isPublic: updateData.isPublic,
      color: updateData.color,
      iconSvg: updateData.iconSvg,
      localityIds: body.localityIds.map(String),
    };
  } catch (error) {
    if (transactionStarted && !transactionCommitted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error('Tier update rollback failed:', rollbackError);
      }
    }

    if (error.number === 2601 || error.number === 2627) {
      throw createHttpError(
        'A tier with this code already exists for this event',
        409,
        'CONFLICT'
      );
    }

    throw error;
  }
}

/**
 * Deletes a tier. Blocked when order items
 * already reference it.
 */
export async function deleteTier({
  eventId,
  tierId,
  user,
}) {
  const deletedById = user?.id;

  if (!deletedById) {
    throw createHttpError(
      'Authenticated user is required',
      401,
      'UNAUTHORIZED'
    );
  }

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted = true;

    const tierResult =
      await GET_TIER_FOR_UPDATE(transaction, { tierId, eventId });

    if (!tierResult.recordset.length) {
      throw createHttpError('Tier not found', 404, 'NOT_FOUND');
    }

    const deleteResult = await DELETE_TIER(transaction, { tierId, eventId });

    const affectedRows = Number(
      deleteResult.recordset[0]?.affectedRows ?? 0
    );

    if (affectedRows !== 1) {
      throw createHttpError('Tier not found', 404, 'NOT_FOUND');
    }

    await transaction.commit();

    transactionCommitted = true;
  } catch (error) {
    if (transactionStarted && !transactionCommitted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error('Tier delete rollback failed:', rollbackError);
      }
    }

    if (error.number === 547) {
      throw createHttpError(
        'Cannot delete a tier that already has orders',
        409,
        'CONFLICT'
      );
    }

    throw error;
  }
}

/**
 * Returns active currencies
 * for administrative forms.
 */
export async function listAdminCurrencies() {
  const result =
    await LIST_ADMIN_CURRENCIES();

  const items =
    result.recordset.map(
      (row) => ({
        id:
          Number(row.id),

        code:
          row.code,

        symbol:
          row.symbol,

        name:
          row.name,

        decimalPlaces:
          Number(
            row.decimalPlaces ??
              2
          ),

        sortOrder:
          Number(
            row.sortOrder ??
              0
          ),
      })
    );

  return {
    items,
    total:
      items.length,
  };
}
/* =========================================================
 * ADMIN PROMOTERS
 * ======================================================= */

/**
 * Returns active promoters for the BackOffice.
 */
export async function getAdminPromoters() {
  const pool =
    await connectDB();

  const result =
    await pool
      .request()
      .query(
        GET_ADMIN_PROMOTERS
      );

  const items =
    result.recordset.map(
      (item) => ({
        id:
          item.id,

        name:
          item.name,

        slug:
          item.slug,

        legalName:
          item.legalName,

        checkoutCode:
          item.checkoutCode,

        isVerified:
          Boolean(
            item.isVerified
          ),
      })
    );

  return {
    items,
    total:
      items.length,
  };
}
