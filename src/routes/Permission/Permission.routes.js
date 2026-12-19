import {
  Router,
} from 'express';

import * as permissionController
  from '../../controllers/Permission/Permission.controller.js';

import {
  auth,
} from '../../middlewares/auth.js';

import {
  allowRoles,
} from '../../middlewares/roles.js';

import {
  validateSchema,
} from '../../middlewares/validate.js';

import {
  permissionRoleIdSchema,
  updateRolePermissionsSchema,
} from '../../validations/Permission.validation.js';

const router =
  Router();

/* =========================================================
 * PERMISSIONS
 * ======================================================= */

/**
 * GET /api/v1/admin/permissions
 *
 * Returns the complete role/module permission matrix.
 *
 * Only super_admin can administer permissions.
 */
router.get(
  '/permissions',
  auth,
  allowRoles(
    'super_admin'
  ),
  permissionController
    .listPermissions
);

/**
 * GET /api/v1/admin/permissions/roles/:roleId
 *
 * Returns all module permissions assigned to one role.
 */
router.get(
  '/permissions/roles/:roleId',
  auth,
  allowRoles(
    'super_admin'
  ),
  validateSchema(
    permissionRoleIdSchema,
    'params'
  ),
  permissionController
    .listPermissionsByRole
);
/**
 * GET /api/v1/admin/permissions/me
 *
 * Returns permissions for the currently
 * authenticated user's role.
 *
 * Available to every authenticated admin user.
 */
router.get(
  '/permissions/me',
  auth,
  permissionController
    .listMyPermissions
);

/**
 * PUT /api/v1/admin/permissions/roles/:roleId
 *
 * Updates the permission matrix for one role.
 */
router.put(
  '/permissions/roles/:roleId',
  auth,
  allowRoles(
    'super_admin'
  ),
  validateSchema(
    permissionRoleIdSchema,
    'params'
  ),
  validateSchema(
    updateRolePermissionsSchema,
    'body'
  ),
  permissionController
    .updateRolePermissions
);

export default router;