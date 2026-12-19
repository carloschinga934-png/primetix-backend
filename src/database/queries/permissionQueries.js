import sql from 'mssql';

import {
  connectDB,
} from '../../config/db.js';

/* =========================================================
 * LIST ALL PERMISSIONS
 * ======================================================= */

/**
 * Returns the full role/module permission matrix.
 */
export async function LIST_ROLE_PERMISSIONS() {
  const pool =
    await connectDB();

  return pool
    .request()
    .query(`
      SELECT
        r.Id AS roleId,
        r.Code AS roleCode,
        r.Name AS roleName,
        r.Description AS roleDescription,

        m.Id AS moduleId,
        m.Code AS moduleCode,
        m.Name AS moduleName,
        m.Description AS moduleDescription,
        m.DisplayOrder AS displayOrder,

        CAST(
          ISNULL(
            rp.CanRead,
            0
          )
          AS BIT
        ) AS canRead,

        CAST(
          ISNULL(
            rp.CanCreate,
            0
          )
          AS BIT
        ) AS canCreate,

        CAST(
          ISNULL(
            rp.CanUpdate,
            0
          )
          AS BIT
        ) AS canUpdate,

        CAST(
          ISNULL(
            rp.CanDelete,
            0
          )
          AS BIT
        ) AS canDelete

      FROM dbo.Roles r

      CROSS JOIN dbo.AdminModules m

      LEFT JOIN dbo.RolePermissions rp
        ON
          rp.RoleId = r.Id
          AND rp.ModuleId = m.Id

      WHERE
        r.IsActive = 1
        AND m.IsActive = 1

      ORDER BY
        r.Name ASC,
        m.DisplayOrder ASC,
        m.Name ASC;
    `);
}

/* =========================================================
 * LIST PERMISSIONS BY ROLE
 * ======================================================= */

/**
 * Returns all active modules and the permissions
 * assigned to one specific role.
 *
 * Even when no RolePermissions row exists,
 * the module is returned with all permissions = false.
 */
export async function LIST_ROLE_PERMISSIONS_BY_ROLE_ID(
  roleId
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'roleId',
    sql.Int,
    roleId
  );

  return request.query(`
    SELECT
      r.Id AS roleId,
      r.Code AS roleCode,
      r.Name AS roleName,
      r.Description AS roleDescription,

      m.Id AS moduleId,
      m.Code AS moduleCode,
      m.Name AS moduleName,
      m.Description AS moduleDescription,
      m.DisplayOrder AS displayOrder,

      CAST(
        ISNULL(
          rp.CanRead,
          0
        )
        AS BIT
      ) AS canRead,

      CAST(
        ISNULL(
          rp.CanCreate,
          0
        )
        AS BIT
      ) AS canCreate,

      CAST(
        ISNULL(
          rp.CanUpdate,
          0
        )
        AS BIT
      ) AS canUpdate,

      CAST(
        ISNULL(
          rp.CanDelete,
          0
        )
        AS BIT
      ) AS canDelete

    FROM dbo.Roles r

    CROSS JOIN dbo.AdminModules m

    LEFT JOIN dbo.RolePermissions rp
      ON
        rp.RoleId = r.Id
        AND rp.ModuleId = m.Id

    WHERE
      r.Id = @roleId
      AND r.IsActive = 1
      AND m.IsActive = 1

    ORDER BY
      m.DisplayOrder ASC,
      m.Name ASC;
  `);
}

/* =========================================================
 * GET ACTIVE ROLE
 * ======================================================= */

export async function GET_ACTIVE_ROLE_BY_ID(
  roleId
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'roleId',
    sql.Int,
    roleId
  );

  return request.query(`
    SELECT
      Id,
      Code,
      Name,
      Description,
      IsActive
    FROM dbo.Roles
    WHERE
      Id = @roleId
      AND IsActive = 1;
  `);
}

/* =========================================================
 * GET ACTIVE MODULE
 * ======================================================= */

export async function GET_ACTIVE_ADMIN_MODULE_BY_ID(
  moduleId
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'moduleId',
    sql.Int,
    moduleId
  );

  return request.query(`
    SELECT
      Id,
      Code,
      Name,
      Description,
      DisplayOrder,
      IsActive
    FROM dbo.AdminModules
    WHERE
      Id = @moduleId
      AND IsActive = 1;
  `);
}

/* =========================================================
 * GET ACTIVE ROLE BY CODE
 * ======================================================= */

export async function GET_ACTIVE_ROLE_BY_CODE(
  roleCode
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'roleCode',
    sql.NVarChar(100),
    roleCode
  );

  return request.query(`
    SELECT
      Id,
      Code,
      Name,
      Description,
      IsActive
    FROM dbo.Roles
    WHERE
      LOWER(Code) = LOWER(@roleCode)
      AND IsActive = 1;
  `);
}

/* =========================================================
 * UPSERT ROLE PERMISSION
 * ======================================================= */

/**
 * Creates the RolePermissions row when it does not
 * exist, or updates it when it already exists.
 */
export async function UPSERT_ROLE_PERMISSION({
  roleId,
  moduleId,
  canRead,
  canCreate,
  canUpdate,
  canDelete,
}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'roleId',
    sql.Int,
    roleId
  );

  request.input(
    'moduleId',
    sql.Int,
    moduleId
  );

  request.input(
    'canRead',
    sql.Bit,
    canRead
      ? 1
      : 0
  );

  request.input(
    'canCreate',
    sql.Bit,
    canCreate
      ? 1
      : 0
  );

  request.input(
    'canUpdate',
    sql.Bit,
    canUpdate
      ? 1
      : 0
  );

  request.input(
    'canDelete',
    sql.Bit,
    canDelete
      ? 1
      : 0
  );

  return request.query(`
    IF EXISTS
    (
      SELECT 1
      FROM dbo.RolePermissions
      WHERE
        RoleId = @roleId
        AND ModuleId = @moduleId
    )
    BEGIN
      UPDATE dbo.RolePermissions
      SET
        CanRead = @canRead,
        CanCreate = @canCreate,
        CanUpdate = @canUpdate,
        CanDelete = @canDelete,
        UpdatedAt = SYSUTCDATETIME()
      WHERE
        RoleId = @roleId
        AND ModuleId = @moduleId;
    END
    ELSE
    BEGIN
      INSERT INTO dbo.RolePermissions
      (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete,
        CreatedAt,
        UpdatedAt
      )
      VALUES
      (
        @roleId,
        @moduleId,
        @canRead,
        @canCreate,
        @canUpdate,
        @canDelete,
        SYSUTCDATETIME(),
        NULL
      );
    END;
  `);
}