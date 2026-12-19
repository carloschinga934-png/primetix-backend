import Joi from 'joi';

/**
 * Shared validator for checkout order routes.
 *
 * Used by:
 * - POST /api/public/checkout/orders/:orderId/confirm
 * - POST /api/public/checkout/orders/:orderId/cancel
 */
const orderIdParamsSchema =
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

/**
 * Datos del comprador.
 *
 * Se reutiliza tanto cuando:
 *
 * - eventualmente el checkout cree una orden con customer;
 * - como cuando asociemos el Customer después,
 *   dentro del checkout.
 *
 * IMPORTANTE:
 *
 * auth0Subject nunca debe confiarse si viene
 * directamente del navegador.
 */
export const checkoutCustomerSchema =
  Joi.object({
    email: Joi.string()
      .trim()
      .email({
        tlds: {
          allow: false,
        },
      })
      .max(200)
      .required(),

    fullName: Joi.string()
      .trim()
      .max(200)
      .optional()
      .allow(''),

    phone: Joi.string()
      .trim()
      .min(5)
      .max(50)
      .required(),

    countryCode: Joi.string()
      .trim()
      .uppercase()
      .min(2)
      .max(3)
      .optional()
      .allow(''),

    locale: Joi.string()
      .trim()
      .max(10)
      .optional()
      .allow(''),

    auth0Subject: Joi.string()
      .trim()
      .max(200)
      .optional()
      .allow(''),

    acceptsMarketing: Joi.boolean()
      .optional(),
  });

/**
 * POST /api/public/checkout/orders
 *
 * Ahora customer es OPCIONAL.
 *
 * Esto permite:
 *
 * 1. seleccionar boletos;
 * 2. crear la reserva pendiente;
 * 3. ir a /checkout/:orderId;
 * 4. capturar allí los datos del comprador;
 * 5. asociar posteriormente CustomerId a la orden.
 */
export const createOrderSchema =
  Joi.object({
    eventSlug: Joi.string()
      .trim()
      .min(1)
      .max(100)
      .required(),

    customer:
      checkoutCustomerSchema
        .optional(),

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
            .optional(),

          tierCode: Joi.string()
            .trim()
            .min(1)
            .max(50)
            .optional(),

          quantity: Joi.number()
            .integer()
            .min(1)
            .max(50)
            .required(),

          seatIds: Joi.array()
            .items(
              Joi.string()
                .max(100)
            )
            .max(50)
            .optional(),

          seatLabels: Joi.array()
            .items(
              Joi.string()
                .max(100)
            )
            .max(50)
            .optional(),
        })
      )
      .min(1)
      .required()
      .custom(
        (
          items,
          helpers
        ) => {
          const hasInvalid =
            items.some(
              (item) =>
                !item.sectionId &&
                !item.tierCode
            );

          if (hasInvalid) {
            return helpers.message(
              'Cada ítem requiere sectionId o tierCode.'
            );
          }

          return items;
        },
        'at-least-one-key'
      ),

    /**
     * @deprecated
     *
     * El backend ya no confía en este valor.
     * El cargo por servicio se obtiene
     * directamente desde el Tier.
     *
     * Se conserva temporalmente por
     * compatibilidad con clientes existentes.
     */
    feeCents: Joi.number()
      .integer()
      .min(0)
      .max(10000000)
      .optional(),

    sourceChannel: Joi.string()
      .trim()
      .max(50)
      .optional(),

    metadata: Joi.object()
      .pattern(
        Joi.string(),
        Joi.string()
          .max(500)
      )
      .optional(),
  });

/**
 * POST /api/public/checkout/orders/:orderId/customer
 *
 * Este esquema lo usaremos para asociar
 * los datos del comprador a una orden
 * que ya existe.
 */
export const attachCustomerSchema =
  checkoutCustomerSchema
    .required();

/**
 * POST /api/public/checkout/orders/:orderId/customer
 */
export const attachCustomerParamsSchema =
  orderIdParamsSchema;

/**
 * POST /api/public/checkout/orders/:orderId/confirm
 */
export const confirmOrderParamsSchema =
  orderIdParamsSchema;

/**
 * POST /api/public/checkout/orders/:orderId/confirm
 */
export const confirmOrderSchema =
  Joi.object({
    paymentProvider: Joi.string()
      .trim()
      .min(1)
      .max(50)
      .required(),

    paymentIntentId: Joi.string()
      .trim()
      .min(1)
      .max(200)
      .required(),

    checkoutId: Joi.string()
      .trim()
      .max(200)
      .optional()
      .allow(''),

    paymentMethod: Joi.string()
      .trim()
      .max(50)
      .optional()
      .allow(''),

    currency: Joi.string()
      .trim()
      .uppercase()
      .max(3)
      .optional()
      .allow(''),

    amountPaidCents: Joi.number()
      .integer()
      .min(0)
      .optional(),

    metadata: Joi.object()
      .pattern(
        Joi.string(),
        Joi.string()
          .max(500)
      )
      .optional(),
  });

/**
 * POST /api/public/checkout/orders/:orderId/cancel
 */
export const cancelOrderParamsSchema =
  orderIdParamsSchema;