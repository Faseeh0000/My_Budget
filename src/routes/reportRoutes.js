import { Router } from 'express';
import { z } from 'zod';
import * as controller from '../controllers/reportController.js';
import { requireAuth } from '../middlewares/requireAuth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();
const periodQuery = validate(
  z.object({
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    months: z.string().optional(),
    endMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
  }),
  'query'
);
router.use(requireAuth);
router.get('/summary', validate(z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }), 'query'), controller.summary);
router.get('/daily', periodQuery, controller.daily);
router.get('/weekly', periodQuery, controller.weekly);
router.get('/monthly', periodQuery, controller.monthly);
router.get('/categories', periodQuery, controller.categories);

export default router;
