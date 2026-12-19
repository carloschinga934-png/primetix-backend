import bcrypt from 'bcryptjs';

import { connectDB } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';
import { listResponse } from '../../utils/listResponse.js';

import {
  GET_ADMIN_USER_BY_EMAIL,
  GET_ADMIN_USER_BY_ID,
  GET_ADMIN_ROLE_BY_ID,
  INSERT_ADMIN_USER,
  LIST_ADMIN_USERS,
  LIST_ADMIN_ROLES,
  SOFT_DELETE_ADMIN_USER,
  UPDATE_ADMIN_PASSWORD_HASH,
  UPDATE_ADMIN_USER,
  UPDATE_ADMIN_USER_STATUS,
} from '../../database/queries/adminQueries.js';

/**
 * Maps a listQuery sort field to a real DB column.
 */
const sortColumnMap = {
  createdAt: 'u.CreatedAt',
  updatedAt: 'u.UpdatedAt',
  email: 'u.Email',
  fullName: 'u.FullName',
  roleName: 'r.Name',
  lastLoginAt: 'u.LastLoginAt',
};

/**
 * Creates a new admin user.
 *
 * If a password is provided it is hashed with bcrypt
 * and stored in the PasswordHash column.
 */
export async function createUser({
  body,
}) {
  const {
    email,
    fullName,
    password,
    roleId,
    authProvider = 'Local',
    externalId = null,
    isActive = true,
  } = body;

  await connectDB();

  const roleResult = await GET_ADMIN_ROLE_BY_ID(roleId);

  if (!roleResult.recordset.length) {
    throw new AppError(
      'El rol seleccionado no existe o está inactivo',
      400,
      'INVALID_ROLE'
    );
  }

  const existingResult = await GET_ADMIN_USER_BY_EMAIL(email);

  if (existingResult.recordset.length) {
    throw new AppError(
      'Ya existe un usuario con ese correo',
      409,
      'EMAIL_IN_USE'
    );
  }

  let passwordHash = null;

  if (password) {
    passwordHash = await bcrypt.hash(password, 10);
  }

  const insertResult = await INSERT_ADMIN_USER({
    email,
    fullName,
    roleId,
    passwordHash,
    authProvider,
    externalId,
    isActive,
  });

  const created = insertResult.recordset[0];

  return {
    user: {
      id: created.Id,
      email: created.Email,
      name: created.FullName,
      roleId: created.RoleId,
      roleName: roleResult.recordset[0].Name,
      roleCode: roleResult.recordset[0].Code,
      authProvider,
      externalId,
      isActive: Boolean(created.IsActive),
    },
  };
}

/**
 * Returns a paginated admin user list.
 */
export async function listUsers(listOptions) {
  const {
    page,
    limit,
    offset,
    sort,
    filters,
  } = listOptions;

  await connectDB();

  const search =
    typeof filters.search === 'string'
      ? filters.search.trim()
      : undefined;

  let isActive;

  if (
    filters.isActive === true ||
    filters.isActive === 'true'
  ) {
    isActive = 1;
  } else if (
    filters.isActive === false ||
    filters.isActive === 'false'
  ) {
    isActive = 0;
  }

  const orderColumn =
    sortColumnMap[sort.field] ??
    'u.CreatedAt';

  const orderDirection =
    sort.direction === 'DESC'
      ? 'DESC'
      : 'ASC';

  const result = await LIST_ADMIN_USERS({
    offset,
    limit,
    search,
    isActive,
    orderColumn,
    orderDirection,
  });

  const total =
    result.recordset.length > 0
      ? Number(result.recordset[0].totalRows)
      : 0;

  const data = result.recordset.map((user) => ({
    id: user.id,
    email: user.email,
    name: user.fullName,
    roleId: user.roleId,
    roleCode: user.roleCode,
    roleName: user.roleName,
    authProvider: user.authProvider,
    externalId: user.externalId,
    isActive: Boolean(user.isActive),
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }));

  return listResponse({
    data,
    total,
    page,
    limit,
  });
}

/**
 * Returns a single admin user by ID.
 */
export async function getUserById(userId) {
  await connectDB();

  const result = await GET_ADMIN_USER_BY_ID(userId);

  if (!result.recordset.length) {
    throw new AppError(
      'Usuario no encontrado',
      404,
      'NOT_FOUND'
    );
  }

  const user = result.recordset[0];

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.fullName,
      roleId: user.roleId,
      roleCode: user.roleCode,
      roleName: user.roleName,
      authProvider: user.authProvider,
      externalId: user.externalId,
      isActive: Boolean(user.isActive),
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  };
}

/**
 * Updates an existing admin user.
 */
export async function updateUser({
  userId,
  body,
}) {
  await connectDB();

  const existingResult = await GET_ADMIN_USER_BY_ID(userId);

  if (!existingResult.recordset.length) {
    throw new AppError(
      'Usuario no encontrado',
      404,
      'NOT_FOUND'
    );
  }

  const current = existingResult.recordset[0];

  const email = body.email ?? current.email;

  if (body.roleId !== undefined) {
    const roleResult = await GET_ADMIN_ROLE_BY_ID(body.roleId);

    if (!roleResult.recordset.length) {
      throw new AppError(
        'El rol seleccionado no existe o está inactivo',
        400,
        'INVALID_ROLE'
      );
    }
  }

  if (body.email && body.email !== current.email) {
    const duplicateResult = await GET_ADMIN_USER_BY_EMAIL(body.email);

    if (duplicateResult.recordset.length) {
      throw new AppError(
        'Ya existe un usuario con ese correo',
        409,
        'EMAIL_IN_USE'
      );
    }
  }

  const fullName = body.fullName ?? current.fullName;
  const roleId = body.roleId ?? current.roleId;
  const authProvider = body.authProvider ?? current.authProvider;
  const externalId = body.externalId ?? current.externalId;
  const isActive = body.isActive ?? Boolean(current.isActive);

  await UPDATE_ADMIN_USER({
    userId,
    email,
    fullName,
    roleId,
    authProvider,
    externalId,
    isActive,
  });

  return getUserById(userId);
}

/**
 * Enables or disables an admin user.
 */
export async function toggleUserStatus({
  userId,
  isActive,
}) {
  await connectDB();

  const existingResult = await GET_ADMIN_USER_BY_ID(userId);

  if (!existingResult.recordset.length) {
    throw new AppError(
      'Usuario no encontrado',
      404,
      'NOT_FOUND'
    );
  }

  await UPDATE_ADMIN_USER_STATUS({
    userId,
    isActive,
  });

  return getUserById(userId);
}

/**
 * Updates an admin user password.
 */
export async function updateUserPassword({
  userId,
  password,
}) {
  await connectDB();

  const existingResult = await GET_ADMIN_USER_BY_ID(userId);

  if (!existingResult.recordset.length) {
    throw new AppError(
      'Usuario no encontrado',
      404,
      'NOT_FOUND'
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await UPDATE_ADMIN_PASSWORD_HASH(userId, passwordHash);

  return getUserById(userId);
}

/**
 * Soft-deletes an admin user.
 */
export async function deleteUser({
  userId,
  currentUser,
}) {
  if (
    currentUser &&
    String(currentUser.id).toLowerCase() ===
      String(userId).toLowerCase()
  ) {
    throw new AppError(
      'No puedes eliminar tu propio usuario',
      400,
      'SELF_DELETE'
    );
  }

  await connectDB();

  const existingResult = await GET_ADMIN_USER_BY_ID(userId);

  if (!existingResult.recordset.length) {
    throw new AppError(
      'Usuario no encontrado',
      404,
      'NOT_FOUND'
    );
  }

  await SOFT_DELETE_ADMIN_USER(userId);
}

/**
 * Returns the list of active roles.
 */
export async function listRoles() {
  await connectDB();

  const result = await LIST_ADMIN_ROLES();

  return {
    data: result.recordset.map((role) => ({
      id: role.Id,
      code: role.Code,
      name: role.Name,
      description: role.Description,
      isActive: Boolean(role.IsActive),
    })),
  };
}