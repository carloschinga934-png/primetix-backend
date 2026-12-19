import { Router } from 'express';

import * as eventController
  from '../../controllers/Event/Event.controller.js';

import { auth }
  from '../../middlewares/auth.js';

import { requirePermission }
  from '../../middlewares/permissions.js';

import { apiLimiter }
  from '../../middlewares/apiLimiter.js';

import { validateOrigin }
  from '../../middlewares/validateOrigin.js';

import { validateSchema }
  from '../../middlewares/validate.js';

import {
  createEventSchema,

  // Full event update / publish
  updateEventSchema,
  eventIdParamSchema,

  // BackOffice event update
  updateAdminEventSchema,

  // Images
  createEventImageSchema,
  updateEventImageSchema,

  // Localities
  createAdminLocalitySchema,
  updateAdminLocalitySchema,

  // Tiers
  createAdminTierSchema,
  updateAdminTierSchema,
  updateAdminTierLocalitiesSchema,
} from '../../validations/Event.validation.js';

const router = Router();

/* =========================================================
 * PROMOTERS
 * ======================================================= */

/**
 * GET /api/v1/admin/promoters
 *
 * Permission:
 * events.read
 */
router.get(
  '/promoters',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'read'
  ),
  eventController.getAdminPromoters
);

/* =========================================================
 * CURRENCIES
 * ======================================================= */

/**
 * GET /api/v1/admin/currencies
 *
 * Permission:
 * events.read
 */
router.get(
  '/currencies',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'read'
  ),
  eventController.listAdminCurrencies
);

/* =========================================================
 * EVENTS
 * ======================================================= */

/**
 * GET /api/v1/admin/events
 *
 * Permission:
 * events.read
 */
router.get(
  '/events',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'read'
  ),
  eventController.listAdminEvents
);

/**
 * POST /api/v1/admin/events
 *
 * Permission:
 * events.create
 */
router.post(
  '/events',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'create'
  ),
  validateSchema(
    createEventSchema
  ),
  eventController.createEvent
);

/**
 * GET /api/v1/admin/events/:eventId
 *
 * Permission:
 * events.read
 */
router.get(
  '/events/:eventId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'read'
  ),
  eventController.getAdminEventById
);

/**
 * PATCH /api/v1/admin/events/:eventId
 *
 * Permission:
 * events.update
 */
router.patch(
  '/events/:eventId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'update'
  ),
  validateSchema(
    updateAdminEventSchema
  ),
  eventController.updateAdminEvent
);

/**
 * PUT /api/v1/admin/events/:id
 *
 * Permission:
 * events.update
 */
router.put(
  '/events/:id',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'update'
  ),
  validateSchema(
    eventIdParamSchema,
    'params'
  ),
  validateSchema(
    updateEventSchema
  ),
  eventController.updateEvent
);

/**
 * POST /api/v1/admin/events/:id/publish
 *
 * Publishing modifies an existing event.
 *
 * Permission:
 * events.update
 */
router.post(
  '/events/:id/publish',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'update'
  ),
  validateSchema(
    eventIdParamSchema,
    'params'
  ),
  eventController.publishEvent
);

/* =========================================================
 * EVENT IMAGES
 * ======================================================= */

/**
 * GET /api/v1/admin/events/:eventId/images
 *
 * Permission:
 * events.read
 */
router.get(
  '/events/:eventId/images',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'read'
  ),
  eventController.getAdminEventImages
);

/**
 * POST /api/v1/admin/events/:eventId/images
 *
 * Permission:
 * events.create
 */
router.post(
  '/events/:eventId/images',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'create'
  ),
  validateSchema(
    createEventImageSchema
  ),
  eventController.createAdminEventImage
);

/**
 * PUT /api/v1/admin/events/:eventId/images/:imageId
 *
 * Permission:
 * events.update
 */
router.put(
  '/events/:eventId/images/:imageId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'update'
  ),
  validateSchema(
    updateEventImageSchema
  ),
  eventController.updateAdminEventImage
);

/**
 * DELETE /api/v1/admin/events/:eventId/images/:imageId
 *
 * Permission:
 * events.delete
 */
router.delete(
  '/events/:eventId/images/:imageId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'delete'
  ),
  eventController.deleteAdminEventImage
);

/* =========================================================
 * LOCALITIES
 * ======================================================= */

/**
 * GET /api/v1/admin/events/:eventId/localities
 *
 * Permission:
 * events.read
 */
router.get(
  '/events/:eventId/localities',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'read'
  ),
  eventController.getAdminEventLocalities
);

/**
 * POST /api/v1/admin/events/:eventId/localities
 *
 * Permission:
 * events.create
 */
router.post(
  '/events/:eventId/localities',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'create'
  ),
  validateSchema(
    createAdminLocalitySchema
  ),
  eventController.createAdminEventLocality
);

/**
 * PUT /api/v1/admin/events/:eventId/localities/:localityId
 *
 * Permission:
 * events.update
 */
router.put(
  '/events/:eventId/localities/:localityId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'update'
  ),
  validateSchema(
    updateAdminLocalitySchema
  ),
  eventController.updateAdminEventLocality
);

/**
 * DELETE /api/v1/admin/events/:eventId/localities/:localityId
 *
 * Permission:
 * events.delete
 */
router.delete(
  '/events/:eventId/localities/:localityId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'delete'
  ),
  eventController.deleteAdminEventLocality
);

/* =========================================================
 * TIERS
 * ======================================================= */

/**
 * GET /api/v1/admin/events/:eventId/tiers
 *
 * Permission:
 * events.read
 */
router.get(
  '/events/:eventId/tiers',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'read'
  ),
  eventController.getAdminEventTiers
);

/**
 * POST /api/v1/admin/events/:eventId/tiers
 *
 * Permission:
 * events.create
 */
router.post(
  '/events/:eventId/tiers',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'create'
  ),
  validateSchema(
    createAdminTierSchema
  ),
  eventController.createAdminEventTier
);

/**
 * PUT /api/v1/admin/events/:eventId/tiers/:tierId
 *
 * Permission:
 * events.update
 */
router.put(
  '/events/:eventId/tiers/:tierId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'update'
  ),
  validateSchema(
    updateAdminTierSchema
  ),
  eventController.updateAdminEventTier
);

/**
 * PUT /api/v1/admin/events/:eventId/tiers/:tierId/localities
 *
 * Permission:
 * events.update
 */
router.put(
  '/events/:eventId/tiers/:tierId/localities',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'update'
  ),
  validateSchema(
    updateAdminTierLocalitiesSchema
  ),
  eventController.updateAdminTierLocalities
);

/**
 * DELETE /api/v1/admin/events/:eventId/tiers/:tierId
 *
 * Permission:
 * events.delete
 */
router.delete(
  '/events/:eventId/tiers/:tierId',
  validateOrigin,
  apiLimiter,
  auth,
  requirePermission(
    'events',
    'delete'
  ),
  eventController.deleteAdminEventTier
);

export default router;