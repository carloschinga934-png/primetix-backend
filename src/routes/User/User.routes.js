import { Router } from 'express';

import * as userController
  from '../../controllers/User/User.controller.js';

import { auth }
  from '../../middlewares/auth.js';

import { requirePermission }
  from '../../middlewares/permissions.js';

import { validateSchema }
  from '../../middlewares/validate.js';

import { listQuery }
  from '../../middlewares/listQuery.js';

import {
  createUserSchema,
  updateUserSchema,
  getUserIdSchema,
  toggleUserStatusSchema,
  resetUserPasswordSchema,
} from '../../validations/User.validation.js';

const router = Router();

/* =========================================================
 * ADMIN USERS
 * ======================================================= */

/**
 * POST /api/v1/admin/users
 *
 * Creates a new administrative user.
 *
 * Permission:
 * users.create
 */
router.post(
  '/users',
  auth,
  requirePermission(
    'users',
    'create'
  ),
  validateSchema(
    createUserSchema,
    'body'
  ),
  userController.createUser
);

/**
 * GET /api/v1/admin/users
 *
 * Returns a paginated administrative
 * user list.
 *
 * Permission:
 * users.read
 */
router.get(
  '/users',
  auth,
  requirePermission(
    'users',
    'read'
  ),
  listQuery({
    allowedSortFields: [
      'createdAt',
      'updatedAt',
      'email',
      'fullName',
      'roleName',
      'lastLoginAt',
    ],

    allowedFilterFields: [
      'search',
      'isActive',
    ],

    defaultSort:
      '-createdAt',

    maxLimit:
      100,
  }),
  userController.listUsers
);

/**
 * GET /api/v1/admin/users/roles
 *
 * Returns active roles available
 * for user administration.
 *
 * Permission:
 * users.read
 */
router.get(
  '/users/roles',
  auth,
  requirePermission(
    'users',
    'read'
  ),
  userController.listRoles
);

/**
 * GET /api/v1/admin/users/:id
 *
 * Returns one administrative user.
 *
 * Permission:
 * users.read
 */
router.get(
  '/users/:id',
  auth,
  requirePermission(
    'users',
    'read'
  ),
  validateSchema(
    getUserIdSchema,
    'params'
  ),
  userController.getUserById
);

/**
 * PUT /api/v1/admin/users/:id
 *
 * Updates an existing administrative user.
 *
 * Permission:
 * users.update
 */
router.put(
  '/users/:id',
  auth,
  requirePermission(
    'users',
    'update'
  ),
  validateSchema(
    getUserIdSchema,
    'params'
  ),
  validateSchema(
    updateUserSchema,
    'body'
  ),
  userController.updateUser
);

/**
 * PATCH /api/v1/admin/users/:id/status
 *
 * Enables or disables an administrative user.
 *
 * Permission:
 * users.update
 */
router.patch(
  '/users/:id/status',
  auth,
  requirePermission(
    'users',
    'update'
  ),
  validateSchema(
    getUserIdSchema,
    'params'
  ),
  validateSchema(
    toggleUserStatusSchema,
    'body'
  ),
  userController.toggleUserStatus
);

/**
 * PATCH /api/v1/admin/users/:id/password
 *
 * Resets an administrative user's password.
 *
 * Permission:
 * users.update
 */
router.patch(
  '/users/:id/password',
  auth,
  requirePermission(
    'users',
    'update'
  ),
  validateSchema(
    getUserIdSchema,
    'params'
  ),
  validateSchema(
    resetUserPasswordSchema,
    'body'
  ),
  userController.updateUserPassword
);

/**
 * DELETE /api/v1/admin/users/:id
 *
 * Soft-deletes an administrative user.
 *
 * Permission:
 * users.delete
 *
 * Current matrix:
 *
 * super_admin -> true
 * admin       -> false
 * editor      -> false
 * viewer      -> false
 */
router.delete(
  '/users/:id',
  auth,
  requirePermission(
    'users',
    'delete'
  ),
  validateSchema(
    getUserIdSchema,
    'params'
  ),
  userController.deleteUser
);

export default router;