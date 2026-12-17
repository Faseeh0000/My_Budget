import Category from '../models/Category.js';
import Expense from '../models/Expense.js';
import { AppError } from '../utils/apiResponse.js';

export async function listCategories(userId, { includeArchived, withTotals }) {
  const filter = { userId };
  if (includeArchived !== 'true') filter.isArchived = false;
  const categories = await Category.find(filter).sort({ name: 1 }).lean();
  if (withTotals !== 'true' || categories.length === 0) return categories;

  const totals = await Expense.aggregate([
    { $match: { userId, categoryId: { $in: categories.map((item) => item._id) } } },
    {
      $group: {
        _id: '$categoryId',
        totalAmount: { $sum: '$amount' },
        expenseCount: { $sum: 1 },
      },
    },
  ]);
  const totalsById = new Map(totals.map((entry) => [entry._id.toString(), entry]));
  return categories.map((category) => ({
    ...category,
    totalAmount: totalsById.get(category._id.toString())?.totalAmount || 0,
    expenseCount: totalsById.get(category._id.toString())?.expenseCount || 0,
  }));
}

export async function createCategory(userId, input) {
  const name = input.name.trim();
  return Category.create({
    userId,
    ...input,
    name,
    normalizedName: name.toLowerCase(),
  });
}

export async function updateCategory(userId, id, input) {
  const category = await Category.findOne({ _id: id, userId });
  if (!category) throw new AppError('Category not found', 404);
  if (input.name) {
    category.name = input.name.trim();
    category.normalizedName = input.name.trim().toLowerCase();
  }
  if (input.icon !== undefined) category.icon = input.icon;
  if (input.color !== undefined) category.color = input.color;
  if (input.isArchived !== undefined) category.isArchived = input.isArchived;
  await category.save();
  return category;
}

export async function removeCategory(userId, id, reassignTo) {
  const category = await Category.findOne({ _id: id, userId });
  if (!category) throw new AppError('Category not found', 404);
  const expenseCount = await Expense.countDocuments({ userId, categoryId: id });
  if (expenseCount && reassignTo) {
    if (reassignTo === id.toString()) {
      throw new AppError('Choose a different category for reassignment', 400);
    }
    const target = await Category.findOne({ _id: reassignTo, userId, isArchived: false });
    if (!target) throw new AppError('Reassignment category not found or unavailable', 400);
    await Expense.updateMany({ userId, categoryId: id }, { $set: { categoryId: target._id } });
  } else if (expenseCount) {
    category.isArchived = true;
    await category.save();
    return { archived: true, category };
  }

  await Category.deleteOne({ _id: id, userId });
  return { archived: false, category: null };
}
