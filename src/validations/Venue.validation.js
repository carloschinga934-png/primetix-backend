import Joi from 'joi';

/**
 * Maximum accepted background image string size.
 * Requirement: maximum 5 MB.
 */
const maxBackgroundImageLength =
  5 * 1024 * 1024;

const uuidSchema = Joi.string().guid({
  version: ['uuidv4'],
});

/**
 * Accepts:
 * - HTTP/HTTPS URL
 * - image data URL
 * - null
 */
const backgroundImageSchema = Joi.string()
  .max(maxBackgroundImageLength)
  .custom((value, helpers) => {
    const isHttpUrl =
      /^https?:\/\/.+/i.test(value);

    const isImageDataUrl =
      /^data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]+$/.test(
        value
      );

    if (!isHttpUrl && !isImageDataUrl) {
      return helpers.error(
        'string.backgroundImage'
      );
    }

    return value;
  })
  .allow(null)
  .messages({
    'string.max':
      'backgroundImage must not exceed 5 MB',

    'string.backgroundImage':
      'backgroundImage must be a valid HTTP URL, HTTPS URL or image data URL',
  });

const viewBoxSchema = Joi.object({
  width: Joi.number()
    .greater(0)
    .max(10000)
    .required()
    .messages({
      'number.greater':
        'viewBox.width must be greater than 0',

      'number.max':
        'viewBox.width must not exceed 10000',

      'any.required':
        'viewBox.width is required',
    }),

  height: Joi.number()
    .greater(0)
    .max(10000)
    .required()
    .messages({
      'number.greater':
        'viewBox.height must be greater than 0',

      'number.max':
        'viewBox.height must not exceed 10000',

      'any.required':
        'viewBox.height is required',
    }),
}).required();

const polygonPointSchema = Joi.object({
  x: Joi.number()
    .required()
    .messages({
      'number.base':
        'polygon point x must be numeric',

      'any.required':
        'polygon point x is required',
    }),

  y: Joi.number()
    .required()
    .messages({
      'number.base':
        'polygon point y must be numeric',

      'any.required':
        'polygon point y is required',
    }),
});

const seatSchema = Joi.object({
  id: uuidSchema
    .required()
    .messages({
      'string.guid':
        'seat id must be a valid UUID',

      'any.required':
        'seat id is required',
    }),

  label: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .required()
    .messages({
      'string.empty':
        'seat label is required',

      'string.max':
        'seat label must not exceed 50 characters',

      'any.required':
        'seat label is required',
    }),

  posX: Joi.number()
    .required()
    .messages({
      'number.base':
        'seat posX must be numeric',

      'any.required':
        'seat posX is required',
    }),

  posY: Joi.number()
    .required()
    .messages({
      'number.base':
        'seat posY must be numeric',

      'any.required':
        'seat posY is required',
    }),

  rowLabel: Joi.string()
    .trim()
    .max(20)
    .allow(null, '')
    .optional(),

  colLabel: Joi.string()
    .trim()
    .max(20)
    .allow(null, '')
    .optional(),

  displayOrder: Joi.number()
    .integer()
    .min(0)
    .optional(),

  status: Joi.string()
    .valid(
      'available',
      'sold',
      'disabled'
    )
    .required()
    .messages({
      'any.only':
        'seat status must be available, sold or disabled',

      'any.required':
        'seat status is required',
    }),

  notes: Joi.string()
    .trim()
    .max(500)
    .allow(null, '')
    .optional(),

  version: Joi.number()
    .integer()
    .min(1)
    .optional(),
});


const tableSchema = Joi.object({
  id: uuidSchema
    .required(),

  x: Joi.number()
    .required(),

  y: Joi.number()
    .required(),

  label: Joi.string()
    .trim()
    .min(1)
    .max(100)
    .required(),

  shape: Joi.string()
    .valid(
      'rectangle',
      'round'
    )
    .required(),

  capacity: Joi.number()
    .integer()
    .min(1)
    .required(),

  width: Joi.number()
    .greater(0)
    .required(),

  height: Joi.number()
    .greater(0)
    .required(),

  seatIds: Joi.array()
    .items(uuidSchema)
    .default([]),
});
const localitySchema = Joi.object({
  id: uuidSchema
    .required()
    .messages({
      'string.guid':
        'locality id must be a valid UUID',

      'any.required':
        'locality id is required',
    }),

  name: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .required()
    .messages({
      'string.empty':
        'locality name is required',

      'string.max':
        'locality name must not exceed 200 characters',

      'any.required':
        'locality name is required',
    }),

  description: Joi.string()
    .trim()
    .max(500)
    .allow(null, '')
    .optional(),

  type: Joi.string()
    .valid(
      'standing',
      'seated'
    )
    .required()
    .messages({
      'any.only':
        'locality type must be standing or seated',

      'any.required':
        'locality type is required',
    }),

  color: Joi.string()
    .pattern(/^#[0-9A-Fa-f]{6}$/)
    .required()
    .messages({
      'string.pattern.base':
        'locality color must be a valid hexadecimal color in #RRGGBB format',

      'any.required':
        'locality color is required',
    }),

  sortOrder: Joi.number()
    .integer()
    .min(0)
    .optional(),

  defaultPriceCents: Joi.number()
    .integer()
    .min(0)
    .required()
    .messages({
      'number.min':
        'defaultPriceCents must be greater than or equal to 0',

      'any.required':
        'defaultPriceCents is required',
    }),

  capacity: Joi.number()
    .integer()
    .greater(0)
    .allow(null)
    .optional(),

  polygon: Joi.array()
    .items(polygonPointSchema)
    .allow(null)
    .optional(),

  rounded: Joi.boolean()
    .default(false),

  roundedRadius: Joi.number()
    .min(0)
    .allow(null)
    .optional(),

  fillStyle: Joi.string()
    .trim()
    .max(20)
    .default('solid'),

  version: Joi.number()
    .integer()
    .min(1)
    .optional(),

  seats: Joi.array()
    .items(seatSchema)
    .default([]),

  tables: Joi.array()
    .items(tableSchema)
    .default([]),
})
  .custom((locality, helpers) => {
    if (locality.type === 'standing') {
      if (
        !Number.isInteger(
          locality.capacity
        ) ||
        locality.capacity <= 0
      ) {
        return helpers.message({
          custom:
            'standing locality capacity is required and must be greater than 0',
        });
      }

      if (
        !Array.isArray(
          locality.polygon
        ) ||
        locality.polygon.length < 3
      ) {
        return helpers.message({
          custom:
            'standing locality polygon is required and must contain at least 3 points',
        });
      }

      if (
        Array.isArray(locality.seats) &&
        locality.seats.length > 0
      ) {
        return helpers.message({
          custom:
            'standing locality seats must be empty',
        });
      }
    }

    if (locality.type === 'seated') {
      if (
        !Array.isArray(locality.seats)
      ) {
        return helpers.message({
          custom:
            'seated locality seats is required',
        });
      }
    }

    return locality;
  })
  .messages({
    'any.custom':
      '{{#message}}',
  });

const decorationSchema = Joi.object({
  id: uuidSchema
    .required()
    .messages({
      'string.guid':
        'decoration id must be a valid UUID',

      'any.required':
        'decoration id is required',
    }),

  kind: Joi.string()
    .trim()
    .min(1)
    .max(50)
    .required()
    .messages({
      'any.required':
        'decoration kind is required',
    }),

  label: Joi.string()
    .trim()
    .max(200)
    .allow(null, '')
    .optional(),

  x: Joi.number()
    .required(),

  y: Joi.number()
    .required(),

  width: Joi.number()
    .greater(0)
    .required(),

  height: Joi.number()
    .greater(0)
    .required(),

  color: Joi.string()
    .pattern(/^#[0-9A-Fa-f]{6}$/)
    .allow(null)
    .optional(),

  borderStyle: Joi.string()
    .trim()
    .max(20)
    .allow(null, '')
    .optional(),
})
  /*
   * DecorationsJson may contain additional editor
   * properties not represented as database columns.
   * They will be preserved during full replacement.
   */
  .unknown(true);

/**
 * POST /api/v1/admin/venues
 */
export const createVenueSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .required(),

  description: Joi.string()
    .trim()
    .allow(null, '')
    .optional(),

  city: Joi.string()
    .trim()
    .max(120)
    .allow(null, '')
    .optional(),

  department: Joi.string()
    .trim()
    .max(120)
    .allow(null, '')
    .optional(),

  municipality: Joi.string()
    .trim()
    .max(120)
    .allow(null, '')
    .optional(),

  addressLine: Joi.string()
    .trim()
    .max(255)
    .allow(null, '')
    .optional(),

  countryCode: Joi.string()
    .trim()
    .uppercase()
    .max(3)
    .allow(null, '')
    .optional(),

  viewBox: viewBoxSchema,

  backgroundImage:
    backgroundImageSchema.optional(),

  snapToGrid: Joi.boolean()
    .default(true),

  gridSize: Joi.number()
    .greater(0)
    .max(100)
    .default(2),

  currencyCode: Joi.string()
    .trim()
    .uppercase()
    .length(3)
    .default('GTQ'),
});

/**
 * PUT /api/v1/admin/venues/:id
 *
 * Full venue state replacement.
 */
/**
 * PUT /api/v1/admin/venues/:id
 *
 * Partial venue update.
 * The venue ID is validated exclusively
 * from the URL parameter.
 */
export const updateVenueSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .optional()
    .messages({
      'string.empty':
        'name must not be empty',

      'string.max':
        'name must not exceed 200 characters',
    }),

  description: Joi.string()
    .trim()
    .allow(null, '')
    .optional(),

  city: Joi.string()
    .trim()
    .max(120)
    .allow(null, '')
    .optional(),

  department: Joi.string()
    .trim()
    .max(120)
    .allow(null, '')
    .optional(),

  municipality: Joi.string()
    .trim()
    .max(120)
    .allow(null, '')
    .optional(),

  addressLine: Joi.string()
    .trim()
    .max(255)
    .allow(null, '')
    .optional(),

  countryCode: Joi.string()
    .trim()
    .uppercase()
    .max(3)
    .allow(null, '')
    .optional(),

  viewBox: Joi.object({
    width: Joi.number()
      .greater(0)
      .max(10000)
      .optional(),

    height: Joi.number()
      .greater(0)
      .max(10000)
      .optional(),
  })
    .min(1)
    .optional(),

  backgroundImage:
    backgroundImageSchema.optional(),

  snapToGrid: Joi.boolean()
    .optional(),

  gridSize: Joi.number()
    .greater(0)
    .max(100)
    .optional(),

  currency: Joi.object({
    id: Joi.number()
      .integer()
      .positive()
      .optional(),

    code: Joi.string()
      .trim()
      .uppercase()
      .length(3)
      .optional(),

    symbol: Joi.string()
      .trim()
      .max(8)
      .optional(),
  })
    .min(1)
    .optional(),

  localities: Joi.array()
    .items(localitySchema)
    .max(200)
    .optional()
    .messages({
      'array.max':
        'localities must not contain more than 200 items',
    }),

  decorations: Joi.array()
    .items(decorationSchema)
    .optional(),

  version: Joi.number()
    .integer()
    .min(1)
    .optional()
    .messages({
      'number.base':
        'version must be numeric',
    }),
})
  .min(1)
  .messages({
    'object.min':
      'At least one field must be provided',
  });

/**
 * Path params for GET and PUT venue routes.
 */
export const getVenueByIdSchema = Joi.object({
  id: uuidSchema
    .required()
    .messages({
      'string.guid':
        'The venue id must be a valid UUID',

      'any.required':
        'The venue id is required',
    }),
});