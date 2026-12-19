import Joi from 'joi';

/* =========================================================
 * ROLE PARAM
 * ======================================================= */

export const permissionRoleIdSchema =
  Joi.object({
    roleId:
      Joi.number()
        .integer()
        .positive()
        .required(),
  });

/* =========================================================
 * PERMISSION ITEM
 * ======================================================= */

const permissionItemSchema =
  Joi.object({
    moduleId:
      Joi.number()
        .integer()
        .positive()
        .required(),

    canRead:
      Joi.boolean()
        .required(),

    canCreate:
      Joi.boolean()
        .required(),

    canUpdate:
      Joi.boolean()
        .required(),

    canDelete:
      Joi.boolean()
        .required(),
  });

/* =========================================================
 * UPDATE ROLE PERMISSIONS
 * ======================================================= */

export const updateRolePermissionsSchema =
  Joi.object({
    permissions:
      Joi.array()
        .items(
          permissionItemSchema
        )
        .min(1)
        .required(),
  });