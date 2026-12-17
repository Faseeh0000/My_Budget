import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import { AppError } from '../utils/apiResponse.js';

const defaultCategories = [
  ['Groceries', 'cart', '#10B981'],
  ['Transport', 'car', '#3B82F6'],
  ['Bills', 'zap', '#F59E0B'],
  ['Rent', 'home', '#8B5CF6'],
  ['Medical', 'heart', '#EF4444'],
  ['Shopping', 'bag', '#EC4899'],
  ['Other', 'tag', '#64748B'],
];

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  currency: user.currency,
});

function createToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), tokenVersion: user.tokenVersion || 0 },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function register({ name, email, password }) {
  const normalizedEmail = email.toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    throw new AppError('An account with this email already exists', 409);
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password: await bcrypt.hash(password, 12),
  });
  await Category.insertMany(
    defaultCategories.map(([categoryName, icon, color]) => ({
      userId: user._id,
      name: categoryName,
      normalizedName: categoryName.toLowerCase(),
      icon,
      color,
    }))
  );
  return { user: publicUser(user), token: createToken(user) };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password +tokenVersion');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Invalid email or password', 401);
  }
  return { user: publicUser(user), token: createToken(user) };
}

export async function requestPasswordReset(email) {
  const smtpConfigured = env.smtp.host && env.smtp.user && env.smtp.pass;
  if (!smtpConfigured) {
    throw new AppError('Password reset email is not configured. Set SMTP settings in backend/.env.', 503);
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return;

  const token = randomBytes(32).toString('hex');
  user.resetPasswordTokenHash = createHash('sha256').update(token).digest('hex');
  user.resetPasswordExpiresAt = new Date(Date.now() + env.resetTokenExpiresMinutes * 60_000);
  await user.save();

  const transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });
  await transporter.sendMail({
    from: env.smtp.from,
    to: user.email,
    subject: 'MyBudget password reset',
    text: `Use this one-time token to reset your MyBudget password: ${token}\nIt expires in ${env.resetTokenExpiresMinutes} minutes.`,
  });
}

export async function resetPassword({ token, password }) {
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt +password');
  if (!user) throw new AppError('Invalid or expired reset token', 400);

  user.password = await bcrypt.hash(password, 12);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();
}

export async function logout(user) {
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
}

export const serializeUser = publicUser;
