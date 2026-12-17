import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/apiResponse.js';

export async function requireAuth(req, _res, next) {
  try {
    const authorization = req.get('authorization') || '';
    const [scheme, token] = authorization.split(' ');
    if (scheme !== 'Bearer' || !token) throw new AppError('Authentication required', 401);

    const payload = jwt.verify(token, env.jwtSecret);
    if (!payload.sub) throw new AppError('Invalid or expired token', 401);

    const user = await User.findById(payload.sub).select('_id name email currency +tokenVersion');
    if (!user) throw new AppError('Invalid or expired token', 401);
    if ((payload.tokenVersion || 0) !== user.tokenVersion) {
      throw new AppError('Invalid or expired token', 401);
    }
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(new AppError('Invalid or expired token', 401));
  }
}
