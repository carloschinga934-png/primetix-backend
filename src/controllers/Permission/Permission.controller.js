import * as permissionService
  from '../../services/Permission/Permission.service.js';

/* =========================================================
 * LIST FULL MATRIX
 * ======================================================= */

export async function listPermissions(
  req,
  res,
  next
) {
  try {
    const result =
      await permissionService
        .listPermissions();

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/* =========================================================
 * LIST BY ROLE
 * ======================================================= */

export async function listPermissionsByRole(
  req,
  res,
  next
) {
  try {
    const roleId =
      Number(
        req.params.roleId
      );

    const result =
      await permissionService
        .listPermissionsByRole(
          roleId
        );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

/* =========================================================
 * UPDATE ROLE PERMISSIONS
 * ======================================================= */

export async function updateRolePermissions(
  req,
  res,
  next
) {
  try {
    const roleId =
      Number(
        req.params.roleId
      );

    const {
      permissions,
    } = req.body;

    const result =
      await permissionService
        .updateRolePermissions({
          roleId,
          permissions,
        });

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}
/* =========================================================
 * CURRENT USER PERMISSIONS
 * ======================================================= */

export async function listMyPermissions(
  req,
  res,
  next
) {
  try {
    const result =
      await permissionService
        .listMyPermissions(
          req.user
        );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}