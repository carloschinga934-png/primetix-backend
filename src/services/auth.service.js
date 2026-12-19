import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import {
  JWT_SECRET,
  JWT_EXPIRES,
} from '../config/jwt.js';

import { AppError } from '../utils/AppError.js';
import { connectDB } from '../config/db.js';

import {
  GET_ADMIN_USER_BY_EMAIL,
  UPDATE_ADMIN_LAST_LOGIN,
} from '../database/queries/adminQueries.js';

/**
 * Authenticates an admin user and returns an access token.
 */
export async function login(req) {
  const {
    email,
    password,
    role: requestedRole,
  } = req.body;

  await connectDB();

  const result =
    await GET_ADMIN_USER_BY_EMAIL(email);

  if (!result.recordset.length) {
    throw new AppError(
      'Invalid credentials',
      401,
      'UNAUTHORIZED'
    );
  }

  const user = result.recordset[0];

  if (
    requestedRole &&
    requestedRole !== user.RoleCode
  ) {
    throw new AppError(
      'Invalid credentials',
      401,
      'UNAUTHORIZED'
    );
  }

  const isPasswordValid =
    await bcrypt.compare(
      password,
      user.PasswordHash
    );

  if (!isPasswordValid) {
    throw new AppError(
      'Invalid credentials',
      401,
      'UNAUTHORIZED'
    );
  }

  await UPDATE_ADMIN_LAST_LOGIN(user.Id);

  const payload = {
    id: user.Id,
    email: user.Email,
    role: user.RoleCode,
  };

  const token = jwt.sign(
    payload,
    JWT_SECRET,
    {
      expiresIn: JWT_EXPIRES,
    }
  );

  return {
    token,
    user: {
      id: user.Id,
      name: user.FullName,
      email: user.Email,
      role: user.RoleCode,
    },
  };
}