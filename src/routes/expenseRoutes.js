import { Router } from 'express';
import { z } from 'zod';
import * as controller from '../controllers/expenseController.js';
import { requireAuth } from '../middlewares/requireAuth.js';
import { validate } from '../middlewares/validate.js';
import { expensePatchSchema, expenseSchema } from '../validators/schemas.js';

const router = Router();
const idParams = validate(z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }), 'params');
const listQuery = validate(
  z.object({
    categoryId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    search: z.string().max(120).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
  'query'
);

router.use(requireAuth);
router.get('/export.csv', controller.exportExpenses);
router.post('/', validate(expenseSchema), controller.createExpense);
router.get('/', listQuery, controller.listExpenses);
router.get('/:id', idParams, controller.getExpense);
router.patch('/:id', idParams, validate(expensePatchSchema), controller.updateExpense);
router.delete('/:id', idParams, controller.deleteExpense);

export default router;
