import {
  Router,
} from 'express';

import * as newsController
  from '../../controllers/News/News.controller.js';

import {
  validateSchema,
} from '../../middlewares/validate.js';

import {
  newsSlugParamSchema,
  listPublicNewsQuerySchema,
} from '../../validations/News.validation.js';

const router = Router();

router.get(
  '/news',
  validateSchema(
    listPublicNewsQuerySchema,
    'query'
  ),
  newsController.listPublicNews
);

router.get(
  '/news/:slug',
  validateSchema(
    newsSlugParamSchema,
    'params'
  ),
  newsController.getPublicNewsBySlug
);

export default router;