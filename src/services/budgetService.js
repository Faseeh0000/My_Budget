import Budget from '../models/Budget.js';
import Expense from '../models/Expense.js';
import { calculateBudgetPercentage, calculateRemainingBudget, getBudgetWarnings } from '../utils/calculations.js';
import { parseMonth } from '../utils/dates.js';

export async function getBudgetSummary(userId, month) {
  const { start, end } = parseMonth(month);
  const [budget, result] = await Promise.all([
    Budget.findOne({ userId, month }).lean(),
    Expense.aggregate([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);
  const monthlyBudget = budget?.amount || 0;
  const totalSpent = result[0]?.total || 0;
  const percentageUsed = calculateBudgetPercentage(monthlyBudget, totalSpent);
  return {
    month,
    monthlyBudget,
    totalSpent,
    remaining: calculateRemainingBudget(monthlyBudget, totalSpent),
    percentageUsed,
    warnings: getBudgetWarnings(percentageUsed),
  };
}

export async function saveBudget(userId, { month, amount }) {
  await Budget.findOneAndUpdate(
    { userId, month },
    { $set: { amount }, $setOnInsert: { userId, month } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  return getBudgetSummary(userId, month);
}
