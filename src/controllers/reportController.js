import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as reportService from '../services/reportService.js';
import { getCurrentMonthKey } from '../utils/dateDefaults.js';

export const summary = asyncHandler(async (req, res) => {
  const data = await reportService.getDashboardSummary(req.user._id, req.query.month);
  return sendSuccess(res, { data });
});

export const daily = asyncHandler(async (req, res) => {
  const data = await reportService.getDailyExpenses(req.user._id, req.query);
  return sendSuccess(res, { data });
});

export const weekly = asyncHandler(async (req, res) => {
  const data = await reportService.getWeeklyExpenses(req.user._id, req.query);
  return sendSuccess(res, { data });
});

export const monthly = asyncHandler(async (req, res) => {
  const data = await reportService.getMonthlyExpenses(req.user._id, {
    ...req.query,
    endMonth: req.query.endMonth || req.query.month || getCurrentMonthKey(),
  });
  return sendSuccess(res, { data });
});

export const categories = asyncHandler(async (req, res) => {
  const data = await reportService.getCategoryExpenses(req.user._id, req.query);
  return sendSuccess(res, { data });
});
