import Joi from 'joi';

/**
 * Create admin user payload.
 */
export const createUserSchema = Joi.object({
  email: Joi.string()
    .trim()
    .email()
    .max(255)
    .required(),

  fullName: Joi.string()
    .trim()
    .min(3)
    .max(150)
    .required(),

  password: Joi.string()
    .min(4)
    .max(255)
    .allow('')
    .optional(),

  roleId: Joi.number()
    .integer()
    .positive()
    .required(),

  authProvider: Joi.string()
    .trim()
    .default('Local'),

  externalId: Joi.string()
    .trim()
    .allow(null)
    .default(null),

  isActive: Joi.boolean()
    .default(true),
});

/**
 * Update admin user payload.
 */
export const updateUserSchema = Joi.object({
  fullName: Joi.string()
    .trim()
    .min(3)
    .max(150)
    .optional(),

  roleId: Joi.number()
    .integer()
    .positive()
    .optional(),

  authProvider: Joi.string()
    .trim()
    .optional(),

  externalId: Joi.string()
    .trim()
    .allow(null)
    .optional(),

  isActive: Joi.boolean()
    .optional(),
})
  .min(1);

/**
 * Admin user id path parameter.
 */
export const getUserIdSchema = Joi.object({
  id: Joi.string()
    .trim()
    .uuid()
    .required(),
});

/**
 * Toggle user status payload.
 */
export const toggleUserStatusSchema = Joi.object({
  isActive: Joi.boolean()
    .required(),
});

/**
 * Reset user password payload.
 */
export const resetUserPasswordSchema = Joi.object({
  password: Joi.string()
    .min(4)
    .max(255)
    .required(),
});