import { AppError } from './apiResponse.js';

export function parseMonth(month) {
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new AppError('Month must use YYYY-MM format', 400);
  }
  const [year, monthNumber] = month.split('-').map(Number);
  const start = new Date(Date.UTC(year, monthNumber - 1, 1));
  const end = new Date(Date.UTC(year, monthNumber, 1));
  return { start, end };
}

export function parseDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new AppError('Date must use YYYY-MM-DD format', 400);
  }
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new AppError('Date is invalid', 400);
  }
  return parsed;
}

export function getRangeFromQuery(query, fallbackMonth) {
  const { startDate, endDate, month } = query;
  if (startDate || endDate) {
    if (!startDate || !endDate) {
      throw new AppError('Both startDate and endDate are required', 400);
    }
    const start = parseDate(startDate);
    const end = parseDate(endDate);
    if (end < start) throw new AppError('endDate must be on or after startDate', 400);
    end.setUTCDate(end.getUTCDate() + 1);
    return { start, end };
  }
  return parseMonth(month || fallbackMonth);
}

export const monthKey = (date) => date.toISOString().slice(0, 7);
export const dateKey = (date) => date.toISOString().slice(0, 10);
