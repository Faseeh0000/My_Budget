import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as expenseService from '../services/expenseService.js';

export const createExpense = asyncHandler(async (req, res) => {
  const expense = await expenseService.createExpense(req.user._id, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Expense created', data: { expense } });
});

export const listExpenses = asyncHandler(async (req, res) => {
  const result = await expenseService.listExpenses(req.user._id, req.query);
  const { expenses, ...meta } = result;
  return sendSuccess(res, { data: { expenses }, meta });
});

export const getExpense = asyncHandler(async (req, res) => {
  const expense = await expenseService.getExpense(req.user._id, req.params.id);
  return sendSuccess(res, { data: { expense } });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const expense = await expenseService.updateExpense(req.user._id, req.params.id, req.body);
  return sendSuccess(res, { message: 'Expense updated', data: { expense } });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  await expenseService.deleteExpense(req.user._id, req.params.id);
  return sendSuccess(res, { message: 'Expense deleted', data: { deleted: true } });
});

function csvCell(value) {
  let text = String(value ?? '');
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export const exportExpenses = asyncHandler(async (req, res) => {
  const expenses = await expenseService.listExpensesForExport(req.user._id, req.query);
  const lines = [
    ['Expense title', 'Amount (PKR)', 'Category', 'Date', 'Notes'].map(csvCell).join(','),
    ...expenses.map((expense) =>
      [
        expense.title,
        expense.amount,
        expense.categoryId?.name || 'Archived category',
        expense.date.toISOString().slice(0, 10),
        expense.notes,
      ]
        .map(csvCell)
        .join(',')
    ),
  ];
  const filename = req.query.month
    ? `mybudget-expenses-${req.query.month}.csv`
    : 'mybudget-expenses.csv';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(`\uFEFF${lines.join('\r\n')}`);
});
