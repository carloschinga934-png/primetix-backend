import { Router } from 'express';

import * as venueController
  from '../../controllers/Venue/Venue.controller.js';

import { auth }
  from '../../middlewares/auth.js';

import { requirePermission }
  from '../../middlewares/permissions.js';

import { validateSchema }
  from '../../middlewares/validate.js';

import { listQuery }
  from '../../middlewares/listQuery.js';

import {
  createVenueSchema,
  updateVenueSchema,
  getVenueByIdSchema,
} from '../../validations/Venue.validation.js';

const router = Router();

/* =========================================================
 * ADMIN VENUES
 *
 * Venues currently belong to the EVENTS permission module.
 * ======================================================= */

/**
 * POST /api/v1/admin/venues
 *
 * Creates a new venue.
 *
 * Permission:
 * events.create
 */
router.post(
  '/venues',
  auth,
  requirePermission(
    'events',
    'create'
  ),
  validateSchema(
    createVenueSchema,
    'body'
  ),
  venueController.createVenue
);

/**
 * PUT /api/v1/admin/venues/:id
 *
 * Replaces the complete venue state.
 *
 * Permission:
 * events.update
 */
router.put(
  '/venues/:id',
  auth,
  requirePermission(
    'events',
    'update'
  ),
  validateSchema(
    getVenueByIdSchema,
    'params'
  ),
  validateSchema(
    updateVenueSchema,
    'body'
  ),
  venueController.updateVenue
);

/**
 * POST /api/v1/admin/venues/:id/publish
 *
 * Publishes an existing venue.
 *
 * Permission:
 * events.update
 */
router.post(
  '/venues/:id/publish',
  auth,
  requirePermission(
    'events',
    'update'
  ),
  validateSchema(
    getVenueByIdSchema,
    'params'
  ),
  venueController.publishVenue
);

/**
 * POST /api/v1/admin/venues/:id/unpublish
 *
 * Returns an existing venue to draft state.
 *
 * Permission:
 * events.update
 */
router.post(
  '/venues/:id/unpublish',
  auth,
  requirePermission(
    'events',
    'update'
  ),
  validateSchema(
    getVenueByIdSchema,
    'params'
  ),
  venueController.unpublishVenue
);

/**
 * GET /api/v1/admin/venues
 *
 * Returns a paginated venue list.
 *
 * Permission:
 * events.read
 */
router.get(
  '/venues',
  auth,
  requirePermission(
    'events',
    'read'
  ),
  listQuery({
    allowedSortFields: [
      'createdAt',
      'updatedAt',
      'name',
      'slug',
      'publishedAt',
    ],

    allowedFilterFields: [
      'published',
      'q',
      'city',
      'department',
      'municipality',
      'countryCode',
    ],

    defaultSort:
      '-createdAt',

    maxLimit:
      100,
  }),
  venueController.listVenues
);

/**
 * GET /api/v1/admin/venues/:id
 *
 * Returns a complete venue by ID.
 *
 * Permission:
 * events.read
 */
router.get(
  '/venues/:id',
  auth,
  requirePermission(
    'events',
    'read'
  ),
  validateSchema(
    getVenueByIdSchema,
    'params'
  ),
  venueController.getVenueById
);

/**
 * DELETE /api/v1/admin/venues/:id
 *
 * Soft-deletes a venue.
 *
 * Permission:
 * events.delete
 */
router.delete(
  '/venues/:id',
  auth,
  requirePermission(
    'events',
    'delete'
  ),
  validateSchema(
    getVenueByIdSchema,
    'params'
  ),
  venueController.deleteVenue
);

export default router;