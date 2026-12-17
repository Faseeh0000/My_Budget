export function calculateRemainingBudget(budget, totalSpent) {
  return Number(budget || 0) - Number(totalSpent || 0);
}

export function calculateBudgetPercentage(budget, totalSpent) {
  const amount = Number(budget || 0);
  return amount > 0 ? Math.round((Number(totalSpent || 0) / amount) * 100) : 0;
}

export function getBudgetWarnings(percentageUsed) {
  return [75, 90, 100].filter((threshold) => percentageUsed >= threshold);
}

export function getWeekStartMonday(date) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const daysSinceMonday = (start.getUTCDay() + 6) % 7;
  start.setUTCDate(start.getUTCDate() - daysSinceMonday);
  return start;
}
