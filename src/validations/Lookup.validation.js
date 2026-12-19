import Joi from 'joi';

const validLookupTypes = [
  'currencies',
  'event-statuses',
  'order-statuses',
  'section-types',
  'decoration-kinds',
  'categories',
  'roles',
];

/**
 * Route parameters for the public lookup endpoint.
 */
export const getLookupParamsSchema = Joi.object({
  type: Joi.string()
    .trim()
    .lowercase()
    .valid(...validLookupTypes)
    .required()
    .messages({
      'any.only': 'Invalid lookup type',
      'any.required': 'Lookup type is required',
    }),
});