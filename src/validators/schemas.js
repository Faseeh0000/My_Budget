import { z } from 'zod';

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must use YYYY-MM format');
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format');
const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID');
const moneySchema = z.number().int().safe().nonnegative();

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export const forgotPasswordSchema = z.object({ email: z.string().trim().email().max(254) });
export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20).max(256),
  password: z.string().min(8).max(128),
});

export const expenseSchema = z.object({
  title: z.string().trim().min(1).max(120),
  amount: z.number().int().safe().positive(),
  categoryId: objectIdSchema,
  date: dateSchema,
  notes: z.string().trim().max(500).optional().default(''),
  billImage: z.union([z.string().max(4_000_000), z.null()]).optional().default(''),
});

export const expensePatchSchema = expenseSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'Provide at least one field to update'
);

export const budgetSchema = z.object({
  month: monthSchema,
  amount: moneySchema,
});

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(50),
  icon: z.string().trim().min(1).max(40).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

export const categoryPatchSchema = categorySchema
  .extend({ isArchived: z.boolean().optional() })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');
