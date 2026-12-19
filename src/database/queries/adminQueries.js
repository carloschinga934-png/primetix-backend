import {
  connectDB,
  sql,
} from '../../config/db.js';

export async function GET_ADMIN_USER_BY_EMAIL(
  email
) {
  const pool = await connectDB();

  const request = pool.request();

  request.input(
    'email',
    sql.NVarChar(255),
    email
  );

  return request.query(`
    SELECT
      u.Id,
      u.Email,
      u.FullName,
      u.RoleId,
      u.PasswordHash,
      u.AuthProvider,
      u.ExternalId,
      u.IsActive,
      u.IsDeleted,
      r.Code AS RoleCode,
      r.Name AS RoleName
    FROM dbo.AdminUsers u
    INNER JOIN dbo.Roles r
      ON r.Id = u.RoleId
    WHERE
      u.Email = @email
      AND u.IsActive = 1
      AND u.IsDeleted = 0;
  `);
}

export async function UPDATE_ADMIN_LAST_LOGIN(
  userId
) {
  const pool = await connectDB();

  const request = pool.request();

  request.input(
    'userId',
    sql.UniqueIdentifier,
    userId
  );

  return request.query(`
    UPDATE dbo.AdminUsers
    SET
      LastLoginAt = SYSUTCDATETIME(),
      UpdatedAt = SYSUTCDATETIME()
    WHERE
      Id = @userId
      AND IsActive = 1
      AND IsDeleted = 0;
  `);
}

export async function UPDATE_ADMIN_PASSWORD_HASH(
  userId,
  passwordHash
) {
  const pool = await connectDB();

  const request = pool.request();

  request.input(
    'userId',
    sql.UniqueIdentifier,
    userId
  );

  request.input(
    'passwordHash',
    sql.NVarChar(255),
    passwordHash
  );

  return request.query(`
    UPDATE dbo.AdminUsers
    SET
      PasswordHash = @passwordHash,
      UpdatedAt = SYSUTCDATETIME()
    WHERE
      Id = @userId
      AND IsDeleted = 0;
  `);
}

export async function GET_ADMIN_ROLE_BY_ID(
  roleId
) {
  const pool = await connectDB();

  const request = pool.request();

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

export async function INSERT_ADMIN_USER({
  email,
  fullName,
  roleId,
  passwordHash,
  authProvider,
  externalId,
  isActive,
}) {
  const pool = await connectDB();

  const request = pool.request();

  request.input(
    'email',
    sql.NVarChar(255),
    email
  );

  request.input(
    'fullName',
    sql.NVarChar(255),
    fullName
  );

  request.input(
    'roleId',
    sql.Int,
    roleId
  );

  request.input(
    'passwordHash',
    sql.NVarChar(255),
    passwordHash ?? null
  );

  request.input(
    'authProvider',
    sql.NVarChar(50),
    authProvider ?? null
  );

  request.input(
    'externalId',
    sql.NVarChar(255),
    externalId ?? null
  );

  request.input(
    'isActive',
    sql.Bit,
    isActive
  );

  return request.query(`
    INSERT INTO dbo.AdminUsers (
      Id,
      Email,
      FullName,
      RoleId,
      PasswordHash,
      AuthProvider,
      ExternalId,
      IsActive,
      IsDeleted,
      CreatedAt,
      UpdatedAt
    )
    OUTPUT
      INSERTED.Id,
      INSERTED.Email,
      INSERTED.FullName,
      INSERTED.RoleId,
      INSERTED.IsActive
    VALUES (
      NEWID(),
      @email,
      @fullName,
      @roleId,
      @passwordHash,
      @authProvider,
      @externalId,
      @isActive,
      0,
      SYSUTCDATETIME(),
      SYSUTCDATETIME()
    );
  `);
}

export async function GET_ADMIN_USER_BY_ID(
  userId
) {
  const pool = await connectDB();

  const request = pool.request();

  request.input(
    'userId',
    sql.UniqueIdentifier,
    userId
  );

  return request.query(`
    SELECT
      u.Id AS id,
      u.Email AS email,
      u.FullName AS fullName,
      u.RoleId AS roleId,
      r.Code AS roleCode,
      r.Name AS roleName,
      u.AuthProvider AS authProvider,
      u.ExternalId AS externalId,
      u.IsActive AS isActive,
      u.LastLoginAt AS lastLoginAt,
      u.CreatedAt AS createdAt,
      u.UpdatedAt AS updatedAt
    FROM dbo.AdminUsers u
    INNER JOIN dbo.Roles r
      ON r.Id = u.RoleId
    WHERE
      u.Id = @userId
      AND u.IsDeleted = 0;
  `);
}

export async function LIST_ADMIN_USERS({
  offset,
  limit,
  search,
  isActive,
  orderColumn,
  orderDirection,
}) {
  const pool = await connectDB();

  const request = pool.request();

  request.input(
    'offset',
    sql.Int,
    offset
  );

  request.input(
    'limit',
    sql.Int,
    limit
  );

  request.input(
    'search',
    sql.NVarChar(255),
    search
      ? `%${search}%`
      : null
  );

  request.input(
    'isActive',
    sql.Bit,
    isActive ?? null
  );

  const allowedColumns = {
    email: 'u.Email',
    fullName: 'u.FullName',
    createdAt: 'u.CreatedAt',
    updatedAt: 'u.UpdatedAt',
    lastLoginAt: 'u.LastLoginAt',
  };

  const safeOrderColumn =
    allowedColumns[orderColumn] ??
    'u.CreatedAt';

  const safeOrderDirection =
    String(orderDirection)
      .toUpperCase() === 'ASC'
      ? 'ASC'
      : 'DESC';

  return request.query(`
    SELECT
      u.Id AS id,
      u.Email AS email,
      u.FullName AS fullName,
      u.RoleId AS roleId,
      r.Code AS roleCode,
      r.Name AS roleName,
      u.AuthProvider AS authProvider,
      u.ExternalId AS externalId,
      u.IsActive AS isActive,
      u.LastLoginAt AS lastLoginAt,
      u.CreatedAt AS createdAt,
      u.UpdatedAt AS updatedAt,
      COUNT(*) OVER() AS totalRows
    FROM dbo.AdminUsers u
    INNER JOIN dbo.Roles r
      ON r.Id = u.RoleId
    WHERE
      u.IsDeleted = 0
      AND (
        @search IS NULL
        OR u.Email LIKE @search
        OR u.FullName LIKE @search
      )
      AND (
        @isActive IS NULL
        OR u.IsActive = @isActive
      )
    ORDER BY
      ${safeOrderColumn}
      ${safeOrderDirection}
    OFFSET @offset ROWS
    FETCH NEXT @limit ROWS ONLY;
  `);
}

export async function UPDATE_ADMIN_USER({
  userId,
  email,
  fullName,
  roleId,
  authProvider,
  externalId,
  isActive,
}) {
  const pool = await connectDB();

  const request = pool.request();

  request.input(
    'userId',
    sql.UniqueIdentifier,
    userId
  );

  request.input(
    'email',
    sql.NVarChar(255),
    email
  );

  request.input(
    'fullName',
    sql.NVarChar(255),
    fullName
  );

  request.input(
    'roleId',
    sql.Int,
    roleId
  );

  request.input(
    'authProvider',
    sql.NVarChar(50),
    authProvider ?? null
  );

  request.input(
    'externalId',
    sql.NVarChar(255),
    externalId ?? null
  );

  request.input(
    'isActive',
    sql.Bit,
    isActive
  );

  return request.query(`
    UPDATE dbo.AdminUsers
    SET
      Email = @email,
      FullName = @fullName,
      RoleId = @roleId,
      AuthProvider = @authProvider,
      ExternalId = @externalId,
      IsActive = @isActive,
      UpdatedAt = SYSUTCDATETIME()
    WHERE
      Id = @userId
      AND IsDeleted = 0;
  `);
}

export async function UPDATE_ADMIN_USER_STATUS({
  userId,
  isActive,
}) {
  const pool = await connectDB();

  const request = pool.request();

  request.input(
    'userId',
    sql.UniqueIdentifier,
    userId
  );

  request.input(
    'isActive',
    sql.Bit,
    isActive
  );

  return request.query(`
    UPDATE dbo.AdminUsers
    SET
      IsActive = @isActive,
      UpdatedAt = SYSUTCDATETIME()
    WHERE
      Id = @userId
      AND IsDeleted = 0;
  `);
}

export async function SOFT_DELETE_ADMIN_USER(
  userId
) {
  const pool = await connectDB();

  const request = pool.request();

  request.input(
    'userId',
    sql.UniqueIdentifier,
    userId
  );

  return request.query(`
    UPDATE dbo.AdminUsers
    SET
      IsDeleted = 1,
      IsActive = 0,
      UpdatedAt = SYSUTCDATETIME()
    WHERE
      Id = @userId
      AND IsDeleted = 0;
  `);
}

export async function LIST_ADMIN_ROLES() {
  const pool = await connectDB();

  return pool.request().query(`
    SELECT
      Id,
      Code,
      Name,
      Description,
      IsActive
    FROM dbo.Roles
    WHERE IsActive = 1
    ORDER BY Name ASC;
  `);
}