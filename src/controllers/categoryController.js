import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as categoryService from '../services/categoryService.js';

export const list = asyncHandler(async (req, res) => {
  const categories = await categoryService.listCategories(req.user._id, req.query);
  return sendSuccess(res, { data: { categories } });
});

export const create = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.user._id, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Category created', data: { category } });
});

export const update = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(req.user._id, req.params.id, req.body);
  return sendSuccess(res, { message: 'Category updated', data: { category } });
});

export const remove = asyncHandler(async (req, res) => {
  const data = await categoryService.removeCategory(req.user._id, req.params.id, req.query.reassignTo);
  return sendSuccess(res, { message: data.archived ? 'Category archived to preserve expenses' : 'Category deleted', data });
});
