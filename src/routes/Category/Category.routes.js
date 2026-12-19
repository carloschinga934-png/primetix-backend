import { Router } from 'express';

import {
  getCategories,
} from '../../controllers/Category/Category.controller.js';

const router = Router();

router.get('/', getCategories);

export default router;