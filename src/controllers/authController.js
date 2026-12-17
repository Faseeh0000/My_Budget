import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Account created', data });
});

export const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  return sendSuccess(res, { message: 'Signed in', data });
});

export const me = asyncHandler(async (req, res) =>
  sendSuccess(res, { data: { user: authService.serializeUser(req.user) } })
);

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user);
  return sendSuccess(res, { message: 'Signed out' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.requestPasswordReset(req.body.email);
  return sendSuccess(res, {
    message: 'If an account exists for that email, a reset token has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body);
  return sendSuccess(res, { message: 'Password updated. You can now sign in.' });
});
