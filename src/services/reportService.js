import Budget from '../models/Budget.js';
import Category from '../models/Category.js';
import Expense from '../models/Expense.js';
import { calculateBudgetPercentage, calculateRemainingBudget, getBudgetWarnings, getWeekStartMonday } from '../utils/calculations.js';
import { dateKey, getRangeFromQuery, monthKey, parseMonth } from '../utils/dates.js';

async function dailyTotals(userId, start, end) {
  return Expense.aggregate([
    { $match: { userId, date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$date', timezone: 'UTC' } },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { _id: 1 } },
  ]);
}

async function categoryTotals(userId, start, end) {
  const totals = await Expense.aggregate([
    { $match: { userId, date: { $gte: start, $lt: end } } },
    { $group: { _id: '$categoryId', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);
  const categoryIds = totals.map((row) => row._id);
  const categories = await Category.find({ userId, _id: { $in: categoryIds } })
    .select('name icon color')
    .lean();
  const categoriesById = new Map(categories.map((category) => [category._id.toString(), category]));
  const grandTotal = totals.reduce((sum, item) => sum + item.total, 0);
  return totals.map((item) => {
    const category = categoriesById.get(item._id.toString());
    return {
      categoryId: item._id,
      name: category?.name || 'Archived category',
      icon: category?.icon || 'tag',
      color: category?.color || '#64748B',
      total: item.total,
      count: item.count,
      percentage: grandTotal ? Math.round((item.total / grandTotal) * 100) : 0,
    };
  });
}

export async function getDashboardSummary(userId, month) {
  const { start, end } = parseMonth(month);
  const [budget, rows, categories, recentTransactions, previousRows] = await Promise.all([
    Budget.findOne({ userId, month }).lean(),
    Expense.aggregate([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    categoryTotals(userId, start, end),
    Expense.find({ userId, date: { $gte: start, $lt: end } })
      .sort({ date: -1, createdAt: -1 })
      .limit(5)
      .populate('categoryId', 'name icon color')
      .lean(),
    (async () => {
      const previousStart = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() - 1, 1));
      const previousEnd = start;
      return Expense.aggregate([
        { $match: { userId, date: { $gte: previousStart, $lt: previousEnd } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]);
    })(),
  ]);

  const totalSpent = rows[0]?.total || 0;
  const monthlyBudget = budget?.amount || 0;
  const now = new Date();
  const focusDate = month === monthKey(now)
    ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    : new Date(end.getTime() - 86_400_000);
  const focusDateKey = dateKey(focusDate);
  const weekStart = getWeekStartMonday(focusDate);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
  const dayStart = new Date(`${focusDateKey}T00:00:00.000Z`);
  const dayEnd = new Date(dayStart);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
  const [dayRows, weekRows] = await Promise.all([
    dailyTotals(userId, dayStart, dayEnd),
    Expense.aggregate([
      { $match: { userId, date: { $gte: weekStart, $lt: weekEnd } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);
  const previousTotal = previousRows[0]?.total || 0;
  return {
    month,
    monthlyBudget,
    totalSpent,
    remaining: calculateRemainingBudget(monthlyBudget, totalSpent),
    percentageUsed: calculateBudgetPercentage(monthlyBudget, totalSpent),
    warnings: getBudgetWarnings(calculateBudgetPercentage(monthlyBudget, totalSpent)),
    dailySpent: dayRows[0]?.total || 0,
    weeklySpent: weekRows[0]?.total || 0,
    categories,
    recentTransactions,
    previousMonthComparison: {
      previousTotal,
      percentageChange: previousTotal === 0
        ? (totalSpent === 0 ? 0 : 100)
        : Math.round(((totalSpent - previousTotal) / previousTotal) * 100),
    },
  };
}

export async function getDailyExpenses(userId, query) {
  const { start, end } = getRangeFromQuery(query, query.month);
  const items = (await dailyTotals(userId, start, end)).map((item) => ({
    date: item._id,
    label: item._id.slice(8, 10),
    total: item.total,
  }));
  return { items };
}

export async function getWeeklyExpenses(userId, query) {
  const { start, end } = getRangeFromQuery(query, query.month);
  const firstWeek = getWeekStartMonday(start);
  const finalWeek = getWeekStartMonday(new Date(end.getTime() - 86_400_000));
  const fullRangeEnd = new Date(finalWeek);
  fullRangeEnd.setUTCDate(fullRangeEnd.getUTCDate() + 7);
  const byWeek = new Map();
  for (const row of await dailyTotals(userId, firstWeek, fullRangeEnd)) {
    const weekStart = getWeekStartMonday(new Date(`${row._id}T00:00:00.000Z`));
    const key = dateKey(weekStart);
    byWeek.set(key, (byWeek.get(key) || 0) + row.total);
  }
  const items = [...byWeek.entries()].map(([weekStart, total]) => {
    const weekEnd = new Date(`${weekStart}T00:00:00.000Z`);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
    return {
      weekStart,
      weekEnd: dateKey(weekEnd),
      label: `${weekStart.slice(5)}–${dateKey(weekEnd).slice(5)}`,
      total,
    };
  });
  return { items };
}

export async function getMonthlyExpenses(userId, { months = '6', endMonth }) {
  const count = Math.min(Math.max(Number.parseInt(months, 10) || 6, 1), 24);
  const { start: end } = parseMonth(endMonth);
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - count + 1, 1));
  const rows = await Expense.aggregate([
    { $match: { userId, date: { $gte: start, $lt: new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 1)) } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$date', timezone: 'UTC' } },
        total: { $sum: '$amount' },
      },
    },
  ]);
  const values = new Map(rows.map((item) => [item._id, item.total]));
  const items = [];
  for (let offset = 0; offset < count; offset += 1) {
    const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + offset, 1));
    const key = monthKey(date);
    items.push({ month: key, label: key.slice(5), total: values.get(key) || 0 });
  }
  return { items };
}

export async function getCategoryExpenses(userId, query) {
  const { start, end } = getRangeFromQuery(query, query.month);
  return { items: await categoryTotals(userId, start, end) };
}
