import Expense from '../models/Expense.js';
import Category from '../models/Category.js';
import { AppError } from '../utils/apiResponse.js';
import { parseDate, parseMonth } from '../utils/dates.js';

async function assertCategory(userId, categoryId, allowArchived = false) {
  const query = { _id: categoryId, userId };
  if (!allowArchived) query.isArchived = false;
  if (!(await Category.exists(query))) throw new AppError('Category not found or unavailable', 400);
}

function toExpenseFields(input) {
  const fields = { ...input };
  if (fields.date) fields.date = parseDate(fields.date);
  if (fields.billImage === null) fields.billImage = '';
  return fields;
}

export async function createExpense(userId, input) {
  await assertCategory(userId, input.categoryId);
  const expense = await Expense.create({ ...toExpenseFields(input), userId });
  return Expense.findById(expense._id).populate('categoryId', 'name icon color isArchived');
}

export async function listExpenses(userId, query) {
  const filter = { userId };
  if (query.categoryId) filter.categoryId = query.categoryId;
  if (query.month) Object.assign(filter, { date: parseMonth(query.month) });
  if (query.startDate || query.endDate) {
    if (!query.startDate || !query.endDate) throw new AppError('Both startDate and endDate are required', 400);
    const start = parseDate(query.startDate);
    const end = parseDate(query.endDate);
    if (end < start) throw new AppError('endDate must be on or after startDate', 400);
    end.setUTCDate(end.getUTCDate() + 1);
    filter.date = { $gte: start, $lt: end };
  }
  if (query.search) {
    const safeSearch = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: safeSearch, $options: 'i' } },
      { notes: { $regex: safeSearch, $options: 'i' } },
    ];
  }
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 500, 1), 500);
  const [expenses, total] = await Promise.all([
    Expense.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('categoryId', 'name icon color isArchived')
      .lean(),
    Expense.countDocuments(filter),
  ]);
  return { expenses, page, limit, total };
}

export async function getExpense(userId, id) {
  const expense = await Expense.findOne({ _id: id, userId })
    .populate('categoryId', 'name icon color isArchived');
  if (!expense) throw new AppError('Expense not found', 404);
  return expense;
}

export async function updateExpense(userId, id, input) {
  const expense = await Expense.findOne({ _id: id, userId });
  if (!expense) throw new AppError('Expense not found', 404);
  if (input.categoryId) {
    const sameExisting = expense.categoryId.toString() === input.categoryId;
    await assertCategory(userId, input.categoryId, sameExisting);
  }
  Object.assign(expense, toExpenseFields(input));
  await expense.save();
  return Expense.findById(expense._id).populate('categoryId', 'name icon color isArchived');
}

export async function deleteExpense(userId, id) {
  const result = await Expense.deleteOne({ _id: id, userId });
  if (!result.deletedCount) throw new AppError('Expense not found', 404);
}

export async function listExpensesForExport(userId, query) {
  const filter = { userId };
  if (query.month) Object.assign(filter, { date: parseMonth(query.month) });
  if (query.startDate || query.endDate) {
    if (!query.startDate || !query.endDate) throw new AppError('Both startDate and endDate are required', 400);
    const start = parseDate(query.startDate);
    const end = parseDate(query.endDate);
    if (end < start) throw new AppError('endDate must be on or after startDate', 400);
    end.setUTCDate(end.getUTCDate() + 1);
    filter.date = { $gte: start, $lt: end };
  }
  return Expense.find(filter)
    .sort({ date: 1, createdAt: 1 })
    .populate('categoryId', 'name')
    .lean();
}
