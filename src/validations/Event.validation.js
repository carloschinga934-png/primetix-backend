import Joi from 'joi';

/* =========================================================
 * COMMON
 * ======================================================= */

const uuidSchema = Joi.string().guid({
  version: ['uuidv4'],
});

/**
 * Service fee configuration used by tiers.
 *
 * fixed:
 *   serviceFeeValue is interpreted as a fixed monetary amount
 *   in the same minor-unit convention used by the API.
 *
 * percentage:
 *   serviceFeeValue is interpreted as a percentage from 0 to 100.
 */
const serviceFeeTypeSchema =
  Joi.string()
    .trim()
    .lowercase()
    .valid(
      'fixed',
      'percentage'
    );

const serviceFeeValueSchema =
  Joi.number()
    .min(0)
    .when(
      'serviceFeeType',
      {
        is: 'percentage',
        then:
          Joi.number()
            .max(100),
      }
    );

/* =========================================================
 * CREATE EVENT
 * ======================================================= */

export const createEventSchema = Joi.object({
  venueId:
    uuidSchema.required(),

  slug:
    Joi.string()
      .trim()
      .lowercase()
      .pattern(
        /^[a-z0-9]+(-[a-z0-9]+)*$/
      )
      .max(200)
      .required(),

  name:
    Joi.string()
      .trim()
      .max(255)
      .required(),

  description:
    Joi.string()
      .allow(
        '',
        null
      ),

  startsAt:
    Joi.date()
      .iso()
      .required(),

  endsAt:
    Joi.date()
      .iso()
      .greater(
        Joi.ref('startsAt')
      )
      .allow(null),

  doorsOpenAt:
    Joi.date()
      .iso()
      .allow(null),

  saleStartsAt:
    Joi.date()
      .iso()
      .allow(null),

  saleEndsAt:
    Joi.date()
      .iso()
      .allow(null),

  eventStatusId:
    Joi.number()
      .integer()
      .positive()
      .required(),

  currencyId:
    Joi.number()
      .integer()
      .positive()
      .required(),

  sectionsJson:
    Joi.string()
      .allow(
        '',
        null
      ),

  decorationsJson:
    Joi.string()
      .allow(
        '',
        null
      ),

  totalCapacity:
    Joi.number()
      .integer()
      .min(0)
      .required(),

  totalSeats:
    Joi.number()
      .integer()
      .min(0)
      .required(),

  capacityOverride:
    Joi.number()
      .integer()
      .min(0)
      .allow(null),

  venueNameSnapshot:
    Joi.string()
      .trim()
      .max(200)
      .required(),

  promoterId:
    uuidSchema
      .allow(null),

  categoryId:
    Joi.number()
      .integer()
      .positive()
      .allow(null),

  city:
    Joi.string()
      .trim()
      .max(255)
      .allow(
        '',
        null
      ),

  addressLine:
    Joi.string()
      .trim()
      .max(500)
      .allow(
        '',
        null
      ),

  coverImageUrl:
    Joi.string()
      .uri({
        scheme: [
          'http',
          'https',
        ],
      })
      .max(500)
      .allow(
        '',
        null
      ),

  inCatalog:
    Joi.boolean()
      .default(false),

  tagline:
    Joi.string()
      .trim()
      .max(255)
      .allow(
        '',
        null
      ),

  tagsJson:
    Joi.string()
      .allow(
        '',
        null
      ),

  minPriceCents:
    Joi.number()
      .integer()
      .min(0)
      .allow(null),

  maxPriceCents:
    Joi.number()
      .integer()
      .min(0)
      .allow(null)
      .when(
        'minPriceCents',
        {
          is:
            Joi.number().exist(),

          then:
            Joi.number().min(
              Joi.ref(
                'minPriceCents'
              )
            ),
        }
      ),

  viewersCount:
    Joi.number()
      .integer()
      .min(0)
      .default(0),
});

/* =========================================================
 * UPDATE ADMIN EVENT
 * ======================================================= */

export const updateAdminEventSchema =
  Joi.object({
    venueId:
      uuidSchema.optional(),

    slug:
      Joi.string()
        .trim()
        .lowercase()
        .pattern(
          /^[a-z0-9]+(-[a-z0-9]+)*$/
        )
        .max(200)
        .optional(),

    name:
      Joi.string()
        .trim()
        .max(255)
        .optional(),

    description:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    startsAt:
      Joi.date()
        .iso()
        .optional(),

    endsAt:
      Joi.date()
        .iso()
        .allow(null)
        .optional(),

    doorsOpenAt:
      Joi.date()
        .iso()
        .allow(null)
        .optional(),

    saleStartsAt:
      Joi.date()
        .iso()
        .allow(null)
        .optional(),

    saleEndsAt:
      Joi.date()
        .iso()
        .allow(null)
        .optional(),

    eventStatusId:
      Joi.number()
        .integer()
        .positive()
        .optional(),

    currencyId:
      Joi.number()
        .integer()
        .positive()
        .optional(),

    sectionsJson:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    decorationsJson:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    totalCapacity:
      Joi.number()
        .integer()
        .min(0)
        .optional(),

    totalSeats:
      Joi.number()
        .integer()
        .min(0)
        .optional(),

    capacityOverride:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .optional(),

    venueNameSnapshot:
      Joi.string()
        .trim()
        .max(200)
        .optional(),

    promoterId:
      uuidSchema
        .allow(null)
        .optional(),

    categoryId:
      Joi.number()
        .integer()
        .positive()
        .allow(null)
        .optional(),

    city:
      Joi.string()
        .trim()
        .max(255)
        .allow(
          '',
          null
        )
        .optional(),

    addressLine:
      Joi.string()
        .trim()
        .max(500)
        .allow(
          '',
          null
        )
        .optional(),

    coverImageUrl:
      Joi.string()
        .uri({
          scheme: [
            'http',
            'https',
          ],
        })
        .max(500)
        .allow(
          '',
          null
        )
        .optional(),

    inCatalog:
      Joi.boolean()
        .optional(),

    tagline:
      Joi.string()
        .trim()
        .max(255)
        .allow(
          '',
          null
        )
        .optional(),

    tagsJson:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    minPriceCents:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .optional(),

    maxPriceCents:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .optional(),

    viewersCount:
      Joi.number()
        .integer()
        .min(0)
        .optional(),
  })
    .min(1)
    .custom(
      (value, helpers) => {
        if (
          value.startsAt &&
          value.endsAt &&
          new Date(
            value.endsAt
          ) <=
            new Date(
              value.startsAt
            )
        ) {
          return helpers.message({
            custom:
              'endsAt must be greater than startsAt',
          });
        }

        if (
          value.saleStartsAt &&
          value.saleEndsAt &&
          new Date(
            value.saleEndsAt
          ) <
            new Date(
              value.saleStartsAt
            )
        ) {
          return helpers.message({
            custom:
              'saleEndsAt must be greater than or equal to saleStartsAt',
          });
        }

        if (
          value.minPriceCents != null &&
          value.maxPriceCents != null &&
          value.maxPriceCents <
            value.minPriceCents
        ) {
          return helpers.message({
            custom:
              'maxPriceCents must be greater than or equal to minPriceCents',
          });
        }

        return value;
      }
    )
    .messages({
      'object.min':
        'At least one field must be provided to update the event',
    });

/* =========================================================
 * ADMIN EVENT PARAMS
 * ======================================================= */

export const adminEventParamsSchema =
  Joi.object({
    eventId:
      uuidSchema.required(),
  });

export const adminEventLocalityParamsSchema =
  Joi.object({
    eventId:
      uuidSchema.required(),

    localityId:
      uuidSchema.required(),
  });

export const adminEventTierParamsSchema =
  Joi.object({
    eventId:
      uuidSchema.required(),

    tierId:
      uuidSchema.required(),
  });

export const adminEventImageParamsSchema =
  Joi.object({
    eventId:
      uuidSchema.required(),

    imageId:
      uuidSchema.required(),
  });

/* =========================================================
 * CREATE ADMIN EVENT IMAGE
 * ======================================================= */

export const createEventImageSchema =
  Joi.object({
    kind:
      Joi.string()
        .trim()
        .lowercase()
        .valid(
          'cover',
          'gallery'
        )
        .required()
        .messages({
          'any.only':
            'kind must be cover or gallery',

          'any.required':
            'kind is required',
        }),

    url:
      Joi.string()
        .trim()
        .uri({
          scheme: [
            'http',
            'https',
          ],
        })
        .max(500)
        .required()
        .messages({
          'string.uri':
            'url must be a valid HTTP or HTTPS URL',

          'string.max':
            'url must not exceed 500 characters',

          'any.required':
            'url is required',
        }),

    altText:
      Joi.string()
        .trim()
        .max(200)
        .allow(
          '',
          null
        ),

    caption:
      Joi.string()
        .trim()
        .max(300)
        .allow(
          '',
          null
        ),

    mimeType:
      Joi.string()
        .trim()
        .max(50)
        .allow(
          '',
          null
        ),

    width:
      Joi.number()
        .integer()
        .positive()
        .allow(null),

    height:
      Joi.number()
        .integer()
        .positive()
        .allow(null),

    sortOrder:
      Joi.number()
        .integer()
        .min(0)
        .default(0),
  });

/* =========================================================
 * UPDATE ADMIN EVENT IMAGE
 * ======================================================= */

export const updateEventImageSchema =
  Joi.object({
    kind:
      Joi.string()
        .trim()
        .lowercase()
        .valid(
          'cover',
          'gallery'
        )
        .optional()
        .messages({
          'any.only':
            'kind must be cover or gallery',
        }),

    url:
      Joi.string()
        .trim()
        .uri({
          scheme: [
            'http',
            'https',
          ],
        })
        .max(500)
        .optional()
        .messages({
          'string.uri':
            'url must be a valid HTTP or HTTPS URL',

          'string.max':
            'url must not exceed 500 characters',
        }),

    altText:
      Joi.string()
        .trim()
        .max(200)
        .allow(
          '',
          null
        )
        .optional(),

    caption:
      Joi.string()
        .trim()
        .max(300)
        .allow(
          '',
          null
        )
        .optional(),

    mimeType:
      Joi.string()
        .trim()
        .max(50)
        .allow(
          '',
          null
        )
        .optional(),

    width:
      Joi.number()
        .integer()
        .positive()
        .allow(null)
        .optional(),

    height:
      Joi.number()
        .integer()
        .positive()
        .allow(null)
        .optional(),

    sortOrder:
      Joi.number()
        .integer()
        .min(0)
        .optional(),
  })
    .min(1)
    .messages({
      'object.min':
        'At least one field must be provided to update the image',
    });

/* =========================================================
 * CREATE ADMIN LOCALITY
 * ======================================================= */

export const createAdminLocalitySchema =
  Joi.object({
    sectionTypeId:
      Joi.number()
        .integer()
        .positive()
        .required(),

    name:
      Joi.string()
        .trim()
        .max(200)
        .required(),

    description:
      Joi.string()
        .trim()
        .max(500)
        .allow(
          '',
          null
        )
        .default(null),

    color:
      Joi.string()
        .trim()
        .max(20)
        .required(),

    sortOrder:
      Joi.number()
        .integer()
        .min(0)
        .default(0),

    defaultPriceCents:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .default(null),

    capacity:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .default(null),

    polygonJson:
      Joi.string()
        .allow(
          '',
          null
        )
        .default(null),

    rounded:
      Joi.boolean()
        .default(false),

    roundedRadius:
      Joi.number()
        .min(0)
        .allow(null)
        .default(null),

    fillStyle:
      Joi.string()
        .trim()
        .max(20)
        .default('solid'),
  });

/* =========================================================
 * UPDATE ADMIN LOCALITY
 * ======================================================= */

export const updateAdminLocalitySchema =
  Joi.object({
    sectionTypeId:
      Joi.number()
        .integer()
        .positive()
        .optional(),

    name:
      Joi.string()
        .trim()
        .max(200)
        .optional(),

    description:
      Joi.string()
        .trim()
        .max(500)
        .allow(
          '',
          null
        )
        .optional(),

    color:
      Joi.string()
        .trim()
        .max(20)
        .optional(),

    sortOrder:
      Joi.number()
        .integer()
        .min(0)
        .optional(),

    defaultPriceCents:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .optional(),

    capacity:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .optional(),

    polygonJson:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    rounded:
      Joi.boolean()
        .optional(),

    roundedRadius:
      Joi.number()
        .min(0)
        .allow(null)
        .optional(),

    fillStyle:
      Joi.string()
        .trim()
        .max(20)
        .optional(),
  })
    .min(1)
    .messages({
      'object.min':
        'At least one field must be provided to update the locality',
    });

/* =========================================================
 * CREATE ADMIN TIER
 * ======================================================= */

export const createAdminTierSchema =
  Joi.object({
    code:
      Joi.string()
        .trim()
        .uppercase()
        .max(50)
        .required(),

    name:
      Joi.string()
        .trim()
        .max(100)
        .required(),

    description:
      Joi.string()
        .trim()
        .allow(
          '',
          null
        )
        .default(null),

    tagline:
      Joi.string()
        .trim()
        .max(200)
        .allow(
          '',
          null
        )
        .default(null),

    priceCents:
      Joi.number()
        .integer()
        .min(0)
        .required(),

    serviceFeeType:
      serviceFeeTypeSchema
        .default('fixed'),

    serviceFeeValue:
      serviceFeeValueSchema
        .default(0),

    currencyId:
      Joi.number()
        .integer()
        .positive()
        .required(),

    totalQuantity:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .default(null),

    maxPerOrder:
      Joi.number()
        .integer()
        .min(1)
        .allow(null)
        .default(10),

    displayOrder:
      Joi.number()
        .integer()
        .min(0)
        .default(0),

    isPublic:
      Joi.boolean()
        .default(true),

    color:
      Joi.string()
        .trim()
        .max(20)
        .allow(
          '',
          null
        )
        .default(null),

    iconSvg:
      Joi.string()
        .allow(
          '',
          null
        )
        .default(null),
  });

/* =========================================================
 * UPDATE ADMIN TIER
 * ======================================================= */

export const updateAdminTierSchema =
  Joi.object({
    code:
      Joi.string()
        .trim()
        .uppercase()
        .max(50)
        .optional(),

    name:
      Joi.string()
        .trim()
        .max(100)
        .optional(),

    description:
      Joi.string()
        .trim()
        .allow(
          '',
          null
        )
        .optional(),

    tagline:
      Joi.string()
        .trim()
        .max(200)
        .allow(
          '',
          null
        )
        .optional(),

    priceCents:
      Joi.number()
        .integer()
        .min(0)
        .optional(),

    serviceFeeType:
      serviceFeeTypeSchema
        .optional(),

    serviceFeeValue:
      serviceFeeValueSchema
        .optional(),

    currencyId:
      Joi.number()
        .integer()
        .positive()
        .optional(),

    totalQuantity:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .optional(),

    maxPerOrder:
      Joi.number()
        .integer()
        .min(1)
        .allow(null)
        .optional(),

    displayOrder:
      Joi.number()
        .integer()
        .min(0)
        .optional(),

    isPublic:
      Joi.boolean()
        .optional(),

    color:
      Joi.string()
        .trim()
        .max(20)
        .allow(
          '',
          null
        )
        .optional(),

    iconSvg:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),
  })
    .and(
      'serviceFeeType',
      'serviceFeeValue'
    )
    .min(1)
    .messages({
      'object.and':
        'serviceFeeType and serviceFeeValue must be provided together',

      'object.min':
        'At least one field must be provided to update the tier',
    });

/* =========================================================
 * UPDATE ADMIN TIER LOCALITIES
 * ======================================================= */

export const updateAdminTierLocalitiesSchema =
  Joi.object({
    localities:
      Joi.array()
        .items(
          Joi.object({
            localityId:
              uuidSchema.required(),

            priceOverrideCents:
              Joi.number()
                .integer()
                .min(0)
                .allow(null)
                .default(null),
          })
        )
        .unique(
          'localityId'
        )
        .required(),
  });

/* =========================================================
 * PUBLIC EVENTS QUERY
 * ======================================================= */

/**
 * Query parameters for the public
 * event catalog.
 */
export const listEventsQuerySchema =
  Joi.object({
    hero:
      Joi.boolean()
        .truthy('true')
        .falsy('false')
        .optional(),

    catalog:
      Joi.boolean()
        .truthy('true')
        .falsy('false')
        .optional(),

    page:
      Joi.number()
        .integer()
        .min(1)
        .default(1),

    limit:
      Joi.number()
        .integer()
        .min(1)
        .max(50)
        .default(20),

    category:
      Joi.string()
        .trim()
        .max(50)
        .optional(),

    promoter:
      Joi.string()
        .trim()
        .max(100)
        .optional(),

    city:
      Joi.string()
        .trim()
        .max(255)
        .optional(),

    fromDate:
      Joi.date()
        .iso()
        .optional(),

    toDate:
      Joi.date()
        .iso()
        .min(
          Joi.ref(
            'fromDate'
          )
        )
        .optional(),

    q:
      Joi.string()
        .trim()
        .max(500)
        .optional(),

    sort:
      Joi.string()
        .valid(
          'startsAt:asc',
          'startsAt:desc',
          'viewers:desc'
        )
        .default(
          'startsAt:asc'
        ),
  });

/* =========================================================
 * PUBLIC EMBED PARAMS
 * ======================================================= */

/**
 * Route parameters for the public
 * event embed endpoint.
 */
export const getEventEmbedParamsSchema =
  Joi.object({
    eventSlug:
      Joi.string()
        .trim()
        .lowercase()
        .pattern(
          /^[a-z0-9-]+$/
        )
        .required()
        .messages({
          'string.pattern.base':
            'eventSlug must contain only lowercase letters, numbers and hyphens',

          'any.required':
            'eventSlug is required',
        }),
  });

/* =========================================================
 * PUBLIC EMBED QUERY
 * ======================================================= */

/**
 * Query parameters for the public
 * event embed endpoint.
 */
export const getEventEmbedQuerySchema =
  Joi.object({
    nocache:
      Joi.boolean()
        .truthy('true')
        .falsy('false')
        .default(false),
  });

/* =========================================================
 * PUBLIC EVENT SLUG PARAMS
 * ======================================================= */

export const getPublicEventSlugParamsSchema =
  Joi.object({
    slug:
      Joi.string()
        .trim()
        .min(1)
        .max(100)
        .required(),
  });

/* =========================================================
 * SINGLE ADMIN EVENT PARAMS
 * ======================================================= */

/**
 * Path params for GET/PUT/publish
 * single-event admin routes.
 */
export const eventIdParamSchema =
  Joi.object({
    id:
      uuidSchema.required(),
  });

/* =========================================================
 * FULL EVENT UPDATE
 * ======================================================= */

/**
 * PUT /api/v1/admin/events/:id
 *
 * Partial update merged onto the current
 * event state. The event ID is validated
 * exclusively from the URL parameter.
 */
export const updateEventSchema =
  Joi.object({
    venueId:
      uuidSchema.optional(),

    slug:
      Joi.string()
        .trim()
        .lowercase()
        .pattern(
          /^[a-z0-9]+(-[a-z0-9]+)*$/
        )
        .max(200)
        .optional(),

    name:
      Joi.string()
        .trim()
        .max(255)
        .optional(),

    description:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    startsAt:
      Joi.date()
        .iso()
        .optional(),

    endsAt:
      Joi.date()
        .iso()
        .allow(null)
        .optional(),

    doorsOpenAt:
      Joi.date()
        .iso()
        .allow(null)
        .optional(),

    saleStartsAt:
      Joi.date()
        .iso()
        .allow(null)
        .optional(),

    saleEndsAt:
      Joi.date()
        .iso()
        .allow(null)
        .optional(),

    eventStatusId:
      Joi.number()
        .integer()
        .positive()
        .optional(),

    currencyId:
      Joi.number()
        .integer()
        .positive()
        .optional(),

    sectionsJson:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    decorationsJson:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    totalCapacity:
      Joi.number()
        .integer()
        .min(0)
        .optional(),

    totalSeats:
      Joi.number()
        .integer()
        .min(0)
        .optional(),

    capacityOverride:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .optional(),

    venueNameSnapshot:
      Joi.string()
        .trim()
        .max(200)
        .optional(),

    promoterId:
      uuidSchema
        .allow(null)
        .optional(),

    categoryId:
      Joi.number()
        .integer()
        .positive()
        .allow(null)
        .optional(),

    city:
      Joi.string()
        .max(255)
        .allow(
          '',
          null
        )
        .optional(),

    addressLine:
      Joi.string()
        .max(500)
        .allow(
          '',
          null
        )
        .optional(),

    coverImageUrl:
      Joi.string()
        .uri({
          scheme: [
            'http',
            'https',
          ],
        })
        .allow(
          '',
          null
        )
        .optional(),

    inCatalog:
      Joi.boolean()
        .optional(),

    tagline:
      Joi.string()
        .max(255)
        .allow(
          '',
          null
        )
        .optional(),

    tagsJson:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    minPriceCents:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .optional(),

    maxPriceCents:
      Joi.number()
        .integer()
        .min(0)
        .allow(null)
        .optional(),

    viewersCount:
      Joi.number()
        .integer()
        .min(0)
        .optional(),

    version:
      Joi.number()
        .integer()
        .min(1)
        .required(),
  })
    .min(1)
    .messages({
      'object.min':
        'At least one field must be provided',
    });

/* =========================================================
 * REMOTE EVENT TIER PARAMS
 * ======================================================= */

/**
 * Path params for tier routes nested
 * under an event.
 */
export const eventTierParamsSchema =
  Joi.object({
    eventId:
      uuidSchema.required(),
  });

/**
 * Path params for a single tier route
 * nested under an event.
 */
export const tierIdParamSchema =
  Joi.object({
    eventId:
      uuidSchema.required(),

    id:
      uuidSchema.required(),
  });

/* =========================================================
 * REMOTE EVENT TIER BODY
 * ======================================================= */

/**
 * POST /api/v1/admin/events/:eventId/tiers
 * PUT  /api/v1/admin/events/:eventId/tiers/:id
 */
export const tierBodySchema =
  Joi.object({
    code:
      Joi.string()
        .trim()
        .lowercase()
        .pattern(
          /^[a-z0-9_-]+$/
        )
        .max(50)
        .required(),

    name:
      Joi.string()
        .trim()
        .max(100)
        .required(),

    description:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    tagline:
      Joi.string()
        .max(200)
        .allow(
          '',
          null
        )
        .optional(),

    priceCents:
      Joi.number()
        .integer()
        .min(0)
        .required(),

    serviceFeeType:
      serviceFeeTypeSchema
        .default('fixed'),

    serviceFeeValue:
      serviceFeeValueSchema
        .default(0),

    currencyCode:
      Joi.string()
        .trim()
        .uppercase()
        .length(3)
        .default('GTQ'),

    totalQuantity:
      Joi.number()
        .integer()
        .positive()
        .allow(null)
        .optional(),

    maxPerOrder:
      Joi.number()
        .integer()
        .positive()
        .allow(null)
        .optional(),

    displayOrder:
      Joi.number()
        .integer()
        .min(0)
        .default(0),

    isPublic:
      Joi.boolean()
        .default(true),

    color:
      Joi.string()
        .pattern(
          /^#[0-9A-Fa-f]{6}$/
        )
        .allow(null)
        .optional(),

    iconSvg:
      Joi.string()
        .allow(
          '',
          null
        )
        .optional(),

    localityIds:
      Joi.array()
        .items(
          uuidSchema
        )
        .min(1)
        .required(),
  });
