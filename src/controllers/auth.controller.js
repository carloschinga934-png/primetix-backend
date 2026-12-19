import * as authService from '../services/auth.service.js';
import { catchAsync } from '../utils/catchAsync.js';

/**
 * Authenticates a user and returns an access token.
 */
export const login = catchAsync(async (req, res) => {
  const data = await authService.login(req);

  return res.status(200).json(data);
});

export const guestLogin = catchAsync(async (req, res) => {
  const data = await authService.guestLogin(req);

  return res.status(200).json(data);
});