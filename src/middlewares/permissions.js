import {
  GET_ACTIVE_ROLE_BY_CODE,
  LIST_ROLE_PERMISSIONS_BY_ROLE_ID,
} from '../database/queries/permissionQueries.js';

/* =========================================================
 * HELPERS
 * ======================================================= */

const ACTION_FIELD_MAP = {
  read: 'canRead',
  create: 'canCreate',
  update: 'canUpdate',
  delete: 'canDelete',
};

function normalizeValue(
  value
) {
  return String(
    value ?? ''
  )
    .trim()
    .toLowerCase();
}

/* =========================================================
 * REQUIRE PERMISSION
 * ======================================================= */

/**
 * Validates a module permission for the
 * currently authenticated user's role.
 *
 * Usage:
 *
 * requirePermission(
 *   'dashboard',
 *   'read'
 * )
 *
 * requirePermission(
 *   'events',
 *   'create'
 * )
 *
 * The auth middleware MUST execute first,
 * because this middleware reads req.user.role.
 */
export function requirePermission(
  moduleCode,
  action = 'read'
) {
  return async (
    req,
    res,
    next
  ) => {
    try {
      const roleCode =
        normalizeValue(
          req.user?.role
        );

      if (!roleCode) {
        const error =
          new Error(
            'User role not found'
          );

        error.status = 401;
        error.code =
          'UNAUTHORIZED';

        return next(
          error
        );
      }

      const normalizedModuleCode =
        normalizeValue(
          moduleCode
        );

      const normalizedAction =
        normalizeValue(
          action
        );

      const permissionField =
        ACTION_FIELD_MAP[
          normalizedAction
        ];

      if (
        !normalizedModuleCode ||
        !permissionField
      ) {
        const error =
          new Error(
            'Invalid permission configuration'
          );

        error.status = 500;
        error.code =
          'PERMISSION_CONFIGURATION_ERROR';

        return next(
          error
        );
      }

      /* ===================================================
       * FIND ROLE
       * ================================================= */

      const roleResult =
        await GET_ACTIVE_ROLE_BY_CODE(
          roleCode
        );

      if (
        !roleResult
          .recordset
          .length
      ) {
        const error =
          new Error(
            'Role not found or inactive'
          );

        error.status = 403;
        error.code =
          'FORBIDDEN';

        return next(
          error
        );
      }

      const role =
        roleResult
          .recordset[0];

      /* ===================================================
       * LOAD ROLE PERMISSIONS
       * ================================================= */

      const permissionsResult =
        await LIST_ROLE_PERMISSIONS_BY_ROLE_ID(
          role.Id
        );

      const permission =
        permissionsResult
          .recordset
          .find(
            (
              item
            ) =>
              normalizeValue(
                item.moduleCode
              ) ===
              normalizedModuleCode
          );

      if (!permission) {
        const error =
          new Error(
            'Access denied'
          );

        error.status = 403;
        error.code =
          'FORBIDDEN';

        return next(
          error
        );
      }

      /* ===================================================
       * CHECK ACTION
       * ================================================= */

      const allowed =
        Boolean(
          permission[
            permissionField
          ]
        );

      if (!allowed) {
        const error =
          new Error(
            'Access denied'
          );

        error.status = 403;
        error.code =
          'FORBIDDEN';

        return next(
          error
        );
      }

      /*
       * Exponemos información útil para
       * controllers/services futuros.
       */
      req.permission = {
        roleId:
          role.Id,

        roleCode:
          role.Code,

        moduleCode:
          normalizedModuleCode,

        action:
          normalizedAction,

        canRead:
          Boolean(
            permission.canRead
          ),

        canCreate:
          Boolean(
            permission.canCreate
          ),

        canUpdate:
          Boolean(
            permission.canUpdate
          ),

        canDelete:
          Boolean(
            permission.canDelete
          ),
      };

      return next();
    } catch (error) {
      return next(
        error
      );
    }
  };
}