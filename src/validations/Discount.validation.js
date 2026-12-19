import Joi from 'joi';

const DISCOUNT_TYPES = [
  'percentage',
  'fixed_amount',
  '2x1',
  'code',
  'token',
];

/**
 * Code/token payload.
 */
const codeTokenSchema = Joi.object({
  code: Joi.string()
    .trim()
    .uppercase()
    .min(1)
    .max(50)
    .required(),

  maxUses: Joi.number()
    .integer()
    .min(1)
    .allow(null)
    .default(null),
});

/**
 * Validates the common discount payload.
 */
const discountPayloadSchema = Joi.object({
  eventId: Joi.string()
    .guid({
      version: [
        'uuidv4',
        'uuidv5',
      ],
    })
    .required(),

  concept: Joi.string()
    .trim()
    .min(1)
    .max(200)
    .required(),

  discountType: Joi.string()
    .valid(...DISCOUNT_TYPES)
    .required(),

  percentageRate: Joi.number()
    .precision(2)
    .min(0)
    .max(100)
    .allow(null)
    .default(null),

  fixedAmount: Joi.number()
    .precision(2)
    .greater(0)
    .allow(null)
    .default(null),

  buyQty: Joi.number()
    .integer()
    .min(2)
    .allow(null)
    .default(null),

  freeQty: Joi.number()
    .integer()
    .min(1)
    .allow(null)
    .default(null),

  sectionId: Joi.string()
    .guid({
      version: [
        'uuidv4',
        'uuidv5',
      ],
    })
    .allow(null)
    .default(null),

  maxAppPerSale: Joi.number()
    .integer()
    .min(1)
    .allow(null)
    .default(null),

  startDate: Joi.date()
    .iso()
    .required(),

  endDate: Joi.date()
    .iso()
    .min(
      Joi.ref('startDate')
    )
    .required(),

  salesDescription: Joi.string()
    .trim()
    .max(400)
    .allow(
      '',
      null
    )
    .default(null),

  codesTokens: Joi.array()
    .items(
      codeTokenSchema
    )
    .unique('code')
    .default([]),
})
  .custom(
    (
      value,
      helpers
    ) => {
      const {
        discountType,
        percentageRate,
        fixedAmount,
        buyQty,
        freeQty,
        sectionId,
        maxAppPerSale,
        codesTokens,
      } = value;

      /*
       * Percentage
       */
      if (
        discountType ===
        'percentage'
      ) {
        if (
          percentageRate == null
        ) {
          return helpers.message({
            custom:
              'percentageRate is required for percentage discounts',
          });
        }

        if (
          fixedAmount != null ||
          buyQty != null ||
          freeQty != null ||
          maxAppPerSale != null
        ) {
          return helpers.message({
            custom:
              'fixedAmount, buyQty, freeQty and maxAppPerSale must be null for percentage discounts',
          });
        }

        if (
          codesTokens.length > 0
        ) {
          return helpers.message({
            custom:
              'codesTokens can only be used with code or token discounts',
          });
        }
      }

      /*
       * Fixed amount
       */
      if (
        discountType ===
        'fixed_amount'
      ) {
        if (
          fixedAmount == null
        ) {
          return helpers.message({
            custom:
              'fixedAmount is required for fixed_amount discounts',
          });
        }

        if (
          percentageRate != null ||
          buyQty != null ||
          freeQty != null ||
          maxAppPerSale != null
        ) {
          return helpers.message({
            custom:
              'percentageRate, buyQty, freeQty and maxAppPerSale must be null for fixed_amount discounts',
          });
        }

        if (
          codesTokens.length > 0
        ) {
          return helpers.message({
            custom:
              'codesTokens can only be used with code or token discounts',
          });
        }
      }

      /*
       * 2x1 / NxM
       */
      if (
        discountType === '2x1'
      ) {
        if (
          buyQty == null ||
          freeQty == null
        ) {
          return helpers.message({
            custom:
              'buyQty and freeQty are required for 2x1 discounts',
          });
        }

        if (
          freeQty >= buyQty
        ) {
          return helpers.message({
            custom:
              'freeQty must be lower than buyQty',
          });
        }

        if (
          maxAppPerSale == null
        ) {
          return helpers.message({
            custom:
              'maxAppPerSale is required for 2x1 discounts',
          });
        }

        if (
          percentageRate != null ||
          fixedAmount != null
        ) {
          return helpers.message({
            custom:
              'percentageRate and fixedAmount must be null for 2x1 discounts',
          });
        }

        if (
          codesTokens.length > 0
        ) {
          return helpers.message({
            custom:
              'codesTokens cannot be used with 2x1 discounts',
          });
        }
      }

      /*
       * Promotional code
       */
      if (
        discountType === 'code'
      ) {
        if (
          percentageRate == null
        ) {
          return helpers.message({
            custom:
              'percentageRate is required for code discounts',
          });
        }

        if (
          fixedAmount != null ||
          buyQty != null ||
          freeQty != null ||
          maxAppPerSale != null
        ) {
          return helpers.message({
            custom:
              'fixedAmount, buyQty, freeQty and maxAppPerSale must be null for code discounts',
          });
        }

        if (
          !codesTokens ||
          codesTokens.length === 0
        ) {
          return helpers.message({
            custom:
              'codesTokens must contain at least one promotional code',
          });
        }
      }

      /*
       * Token
       */
      if (
        discountType === 'token'
      ) {
        if (
          percentageRate == null
        ) {
          return helpers.message({
            custom:
              'percentageRate is required for token discounts',
          });
        }

        if (
          fixedAmount != null ||
          buyQty != null ||
          freeQty != null ||
          maxAppPerSale != null
        ) {
          return helpers.message({
            custom:
              'fixedAmount, buyQty, freeQty and maxAppPerSale must be null for token discounts',
          });
        }

        if (
          !codesTokens ||
          codesTokens.length === 0
        ) {
          return helpers.message({
            custom:
              'codesTokens must contain at least one token',
          });
        }

        const invalidToken =
          codesTokens.find(
            (item) =>
              item.maxUses !== 1
          );

        if (invalidToken) {
          return helpers.message({
            custom:
              'Every token must have maxUses equal to 1',
          });
        }
      }

      /*
       * sectionId is intended
       * for locality-restricted 2x1.
       */
      if (
        sectionId != null &&
        discountType !== '2x1'
      ) {
        return helpers.message({
          custom:
            'sectionId can only be used with 2x1 discounts',
        });
      }

      return value;
    }
  );

/**
 * POST /api/v1/admin/discounts
 */
export const createDiscountSchema =
  discountPayloadSchema;

/**
 * PUT /api/v1/admin/discounts/:id
 */
export const updateDiscountSchema =
  discountPayloadSchema;

/**
 * GET/PUT/DELETE
 * /api/v1/admin/discounts/:id
 */
export const getDiscountByIdSchema =
  Joi.object({
    id: Joi.number()
      .integer()
      .positive()
      .required(),
  });

/**
 * GET /api/v1/admin/discounts
 */
export const listDiscountsQuerySchema =
  Joi.object({
    eventId: Joi.string()
      .guid({
        version: [
          'uuidv4',
          'uuidv5',
        ],
      })
      .required(),

    type: Joi.string()
      .valid(
        ...DISCOUNT_TYPES
      )
      .optional(),

    onlyActive: Joi.boolean()
      .truthy('true')
      .falsy('false')
      .optional(),
  });

/**
 * GET /api/v1/admin/discounts/events
 */
export const listDiscountEventsQuerySchema =
  Joi.object({
    status: Joi.string()
      .valid(
        'draft',
        'on_sale',
        'sold_out',
        'postponed',
        'cancelled',
        'finished'
      )
      .optional(),
  });
  /**
 * GET /api/public/events/:slug/discounts
 */
export const getPublicDiscountsParamsSchema =
  Joi.object({
    slug: Joi.string()
      .trim()
      .min(1)
      .max(100)
      .required(),
  });

export const getPublicDiscountsQuerySchema =
  Joi.object({
    type: Joi.string()
      .valid(
        ...DISCOUNT_TYPES
      )
      .optional(),

    section: Joi.string()
      .guid({
        version: [
          'uuidv4',
          'uuidv5',
        ],
      })
      .optional(),
  });
 /**
 * POST /api/public/checkout/discounts/validate
 */
export const validatePublicDiscountSchema =
  Joi.object({
    eventSlug: Joi.string()
      .trim()
      .min(1)
      .max(100)
      .required(),

    code: Joi.string()
      .trim()
      .uppercase()
      .min(1)
      .max(50)
      .required(),

    items: Joi.array()
      .items(
        Joi.object({
          sectionId: Joi.string()
            .guid({
              version: [
                'uuidv4',
                'uuidv5',
              ],
            })
            .required(),

          quantity: Joi.number()
            .integer()
            .min(1)
            .required(),
        })
      )
      .min(1)
      .required(),
  });

  export const redeemPublicDiscountParamsSchema =
  Joi.object({
    orderId: Joi.string()
      .guid({
        version: [
          'uuidv4',
          'uuidv5',
        ],
      })
      .required(),
  });

export const redeemPublicDiscountSchema =
  Joi.object({
    code: Joi.string()
      .trim()
      .uppercase()
      .min(1)
      .max(50)
      .required(),
  });
