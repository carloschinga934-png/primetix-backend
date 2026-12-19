import {
  GET_ACTIVE_ROLE_BY_ID,
  GET_ACTIVE_ROLE_BY_CODE,
  GET_ACTIVE_ADMIN_MODULE_BY_ID,
  LIST_ROLE_PERMISSIONS,
  LIST_ROLE_PERMISSIONS_BY_ROLE_ID,
  UPSERT_ROLE_PERMISSION,
} from '../../database/queries/permissionQueries.js';

import {
  AppError,
} from '../../utils/AppError.js';

/* =========================================================
 * HELPERS
 * ======================================================= */

function mapPermissionRow(
  row
) {
  return {
    roleId:
      row.roleId,

    roleCode:
      row.roleCode,

    roleName:
      row.roleName,

    roleDescription:
      row.roleDescription,

    moduleId:
      row.moduleId,

    moduleCode:
      row.moduleCode,

    moduleName:
      row.moduleName,

    moduleDescription:
      row.moduleDescription,

    displayOrder:
      Number(
        row.displayOrder ??
        0
      ),

    canRead:
      Boolean(
        row.canRead
      ),

    canCreate:
      Boolean(
        row.canCreate
      ),

    canUpdate:
      Boolean(
        row.canUpdate
      ),

    canDelete:
      Boolean(
        row.canDelete
      ),
  };
}

/* =========================================================
 * LIST FULL MATRIX
 * ======================================================= */

export async function listPermissions() {
  const result =
    await LIST_ROLE_PERMISSIONS();

  const rows =
    result.recordset.map(
      mapPermissionRow
    );

  const rolesMap =
    new Map();

  for (
    const permission of
    rows
  ) {
    if (
      !rolesMap.has(
        permission.roleId
      )
    ) {
      rolesMap.set(
        permission.roleId,
        {
          id:
            permission.roleId,

          code:
            permission.roleCode,

          name:
            permission.roleName,

          description:
            permission.roleDescription,

          permissions:
            [],
        }
      );
    }

    rolesMap
      .get(
        permission.roleId
      )
      .permissions
      .push({
        moduleId:
          permission.moduleId,

        moduleCode:
          permission.moduleCode,

        moduleName:
          permission.moduleName,

        moduleDescription:
          permission.moduleDescription,

        displayOrder:
          permission.displayOrder,

        canRead:
          permission.canRead,

        canCreate:
          permission.canCreate,

        canUpdate:
          permission.canUpdate,

        canDelete:
          permission.canDelete,
      });
  }

  return {
    data:
      Array.from(
        rolesMap.values()
      ),
  };
}

/* =========================================================
 * LIST BY ROLE
 * ======================================================= */

export async function listPermissionsByRole(
  roleId
) {
  const roleResult =
    await GET_ACTIVE_ROLE_BY_ID(
      roleId
    );

  if (
    !roleResult
      .recordset
      .length
  ) {
    throw new AppError(
      'Rol no encontrado o inactivo',
      404,
      'ROLE_NOT_FOUND'
    );
  }

  const result =
    await LIST_ROLE_PERMISSIONS_BY_ROLE_ID(
      roleId
    );

  const permissions =
    result.recordset.map(
      mapPermissionRow
    );

  const role =
    roleResult.recordset[0];

  return {
    data: {
      role: {
        id:
          role.Id,

        code:
          role.Code,

        name:
          role.Name,

        description:
          role.Description,
      },

      permissions:
        permissions.map(
          (
            permission
          ) => ({
            moduleId:
              permission.moduleId,

            moduleCode:
              permission.moduleCode,

            moduleName:
              permission.moduleName,

            moduleDescription:
              permission.moduleDescription,

            displayOrder:
              permission.displayOrder,

            canRead:
              permission.canRead,

            canCreate:
              permission.canCreate,

            canUpdate:
              permission.canUpdate,

            canDelete:
              permission.canDelete,
          })
        ),
    },
  };
}

/* =========================================================
 * UPDATE ROLE PERMISSIONS
 * ======================================================= */

export async function updateRolePermissions({
  roleId,
  permissions,
}) {
  const roleResult =
    await GET_ACTIVE_ROLE_BY_ID(
      roleId
    );

  if (
    !roleResult
      .recordset
      .length
  ) {
    throw new AppError(
      'Rol no encontrado o inactivo',
      404,
      'ROLE_NOT_FOUND'
    );
  }

  const role =
    roleResult.recordset[0];

  /*
   * El super_admin debe conservar acceso total.
   *
   * No permitimos modificarlo desde esta API
   * para evitar bloquear accidentalmente el
   * único rol con control completo del sistema.
   */
  if (
    String(
      role.Code
    ).toLowerCase() ===
    'super_admin'
  ) {
    throw new AppError(
      'Los permisos del Super Administrador no pueden modificarse',
      400,
      'SUPER_ADMIN_PERMISSIONS_LOCKED'
    );
  }

  /*
   * Detectamos módulos repetidos en el payload.
   */
  const moduleIds =
    permissions.map(
      (
        permission
      ) =>
        permission.moduleId
    );

  const uniqueModuleIds =
    new Set(
      moduleIds
    );

  if (
    uniqueModuleIds.size !==
    moduleIds.length
  ) {
    throw new AppError(
      'El payload contiene módulos duplicados',
      400,
      'DUPLICATE_MODULE_PERMISSION'
    );
  }

  for (
    const permission of
    permissions
  ) {
    const moduleResult =
      await GET_ACTIVE_ADMIN_MODULE_BY_ID(
        permission.moduleId
      );

    if (
      !moduleResult
        .recordset
        .length
    ) {
      throw new AppError(
        `El módulo ${permission.moduleId} no existe o está inactivo`,
        400,
        'INVALID_MODULE'
      );
    }

    /*
     * Regla de consistencia:
     *
     * Si el rol no puede leer el módulo,
     * tampoco puede crear, actualizar
     * ni eliminar dentro de él.
     */
    const canRead =
      Boolean(
        permission.canRead
      );

    const canCreate =
      canRead
        ? Boolean(
            permission.canCreate
          )
        : false;

    const canUpdate =
      canRead
        ? Boolean(
            permission.canUpdate
          )
        : false;

    const canDelete =
      canRead
        ? Boolean(
            permission.canDelete
          )
        : false;

    await UPSERT_ROLE_PERMISSION({
      roleId,
      moduleId:
        permission.moduleId,

      canRead,
      canCreate,
      canUpdate,
      canDelete,
    });
  }

  return listPermissionsByRole(
    roleId
  );
}
/* =========================================================
 * CURRENT USER PERMISSIONS
 * ======================================================= */

export async function listMyPermissions(
  currentUser
) {
  const roleCode =
    currentUser?.role
      ?.toString()
      .trim()
      .toLowerCase();

  if (!roleCode) {
    throw new AppError(
      'El usuario autenticado no tiene un rol válido',
      403,
      'ROLE_REQUIRED'
    );
  }

  const roleResult =
    await GET_ACTIVE_ROLE_BY_CODE(
      roleCode
    );

  if (
    !roleResult
      .recordset
      .length
  ) {
    throw new AppError(
      'Rol no encontrado o inactivo',
      403,
      'ROLE_NOT_FOUND'
    );
  }

  const role =
    roleResult.recordset[0];

  const result =
    await LIST_ROLE_PERMISSIONS_BY_ROLE_ID(
      role.Id
    );

  return {
    data: {
      role: {
        id:
          role.Id,

        code:
          role.Code,

        name:
          role.Name,

        description:
          role.Description,
      },

      permissions:
        result.recordset.map(
          (row) => ({
            moduleId:
              row.moduleId,

            moduleCode:
              row.moduleCode,

            moduleName:
              row.moduleName,

            moduleDescription:
              row.moduleDescription,

            displayOrder:
              Number(
                row.displayOrder ??
                0
              ),

            canRead:
              Boolean(
                row.canRead
              ),

            canCreate:
              Boolean(
                row.canCreate
              ),

            canUpdate:
              Boolean(
                row.canUpdate
              ),

            canDelete:
              Boolean(
                row.canDelete
              ),
          })
        ),
    },
  };
}