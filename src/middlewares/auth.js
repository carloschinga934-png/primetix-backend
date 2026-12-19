import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/jwt.js';

export function auth(req, res, next) {
  try {
    const authHeader =
      req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message:
            'Authorization token is required',
        },
      });
    }

    const token =
      authHeader.startsWith(
        'Bearer '
      )
        ? authHeader.split(' ')[1]
        : null;

    if (!token) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message:
            'Invalid authorization token format',
        },
      });
    }

    const decoded =
      jwt.verify(
        token,
        JWT_SECRET
      );

    req.user = decoded;

    return next();
  } catch (error) {
    if (
      error.name ===
      'TokenExpiredError'
    ) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message:
            'Token expired',
        },
      });
    }

    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message:
          'Invalid token',
      },
    });
  }
}