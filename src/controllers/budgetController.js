import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getBudgetSummary, saveBudget } from '../services/budgetService.js';

export const getByMonth = asyncHandler(async (req, res) => {
  const data = await getBudgetSummary(req.user._id, req.params.month);
  return sendSuccess(res, { data });
});

export const upsert = asyncHandler(async (req, res) => {
  const data = await saveBudget(req.user._id, req.body);
  return sendSuccess(res, { message: 'Budget saved', data });
});
