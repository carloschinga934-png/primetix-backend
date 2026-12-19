import {
  Router,
} from 'express';

import * as newsController
  from '../../controllers/News/News.controller.js';

import {
  auth,
} from '../../middlewares/auth.js';

import {
  requirePermission,
} from '../../middlewares/permissions.js';

import {
  validateSchema,
} from '../../middlewares/validate.js';

import {
  createNewsSchema,
  updateNewsSchema,
  newsIdParamSchema,
  listAdminNewsQuerySchema,
} from '../../validations/News.validation.js';

const router = Router();

router.get(
  '/news',
  auth,
  requirePermission(
    'news',
    'read'
  ),
  validateSchema(
    listAdminNewsQuerySchema,
    'query'
  ),
  newsController.listAdminNews
);

router.get(
  '/news/:id',
  auth,
  requirePermission(
    'news',
    'read'
  ),
  validateSchema(
    newsIdParamSchema,
    'params'
  ),
  newsController.getNewsById
);

router.post(
  '/news',
  auth,
  requirePermission(
    'news',
    'create'
  ),
  validateSchema(
    createNewsSchema,
    'body'
  ),
  newsController.createNews
);

router.put(
  '/news/:id',
  auth,
  requirePermission(
    'news',
    'update'
  ),
  validateSchema(
    newsIdParamSchema,
    'params'
  ),
  validateSchema(
    updateNewsSchema,
    'body'
  ),
  newsController.updateNews
);

router.post(
  '/news/:id/publish',
  auth,
  requirePermission(
    'news',
    'update'
  ),
  validateSchema(
    newsIdParamSchema,
    'params'
  ),
  newsController.publishNews
);

router.delete(
  '/news/:id',
  auth,
  requirePermission(
    'news',
    'delete'
  ),
  validateSchema(
    newsIdParamSchema,
    'params'
  ),
  newsController.deleteNews
);

export default router;