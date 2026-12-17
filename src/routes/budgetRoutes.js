import { Router } from 'express';
import { z } from 'zod';
import * as controller from '../controllers/budgetController.js';
import { requireAuth } from '../middlewares/requireAuth.js';
import { validate } from '../middlewares/validate.js';
import { budgetSchema } from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);
router.post('/', validate(budgetSchema), controller.upsert);
router.get('/:month', validate(z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }), 'params'), controller.getByMonth);

export default router;
