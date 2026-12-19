import Joi from 'joi';

/**
 * Login payload validation.
 */
export const loginSchema = Joi.object({
  email: Joi.string()
    .trim()
    .email()
    .max(100)
    .required(),

  password: Joi.string()
    .min(4)
    .max(255)
    .required(),

  role: Joi.string()
    .trim()
    .max(50)
    .optional(),
});