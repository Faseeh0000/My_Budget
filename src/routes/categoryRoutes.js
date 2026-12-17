import { Router } from 'express';
import { z } from 'zod';
import * as controller from '../controllers/categoryController.js';
import { requireAuth } from '../middlewares/requireAuth.js';
import { validate } from '../middlewares/validate.js';
import { categoryPatchSchema, categorySchema } from '../validators/schemas.js';

const router = Router();
const idParams = validate(z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }), 'params');
router.use(requireAuth);
router.get('/', controller.list);
router.post('/', validate(categorySchema), controller.create);
router.patch('/:id', idParams, validate(categoryPatchSchema), controller.update);
router.delete(
  '/:id',
  idParams,
  validate(z.object({ reassignTo: z.string().regex(/^[a-f\d]{24}$/i).optional() }), 'query'),
  controller.remove
);

export default router;
