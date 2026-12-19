import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import * as eventController from '../../controllers/Event/Event.controller.js';

import { validateSchema } from '../../middlewares/validate.js';

import {
  listEventsQuerySchema,
  getEventEmbedParamsSchema,
  getEventEmbedQuerySchema,
  getPublicEventSlugParamsSchema,
} from '../../validations/Event.validation.js';

const router = Router();

const publicEventsLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,

  handler: (req, res, next) => {
    const error = new Error(
      'Too many requests. Please try again in one minute.'
    );

    error.status = 429;
    error.code = 'RATE_LIMIT_EXCEEDED';

    return next(error);
  },
});

const eventEmbedLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,

  handler: (req, res, next) => {
    const error = new Error(
      'Too many embed requests. Please try again in one minute.'
    );

    error.status = 429;
    error.code = 'RATE_LIMIT_EXCEEDED';

    return next(error);
  },
});

/**
 * GET /api/v1/events
 * Returns the public event catalog.
 */
router.get(
  '/events',
  publicEventsLimiter,
  validateSchema(
    listEventsQuerySchema,
    'query'
  ),
  eventController.listEvents
);

/**
 * GET /api/public/events/:slug/images
 * Returns active gallery images
 * for a public event.
 */
router.get(
  '/events/:slug/images',
  publicEventsLimiter,
  eventController.getPublicEventImages
);
/**
 * GET /api/public/events/:slug/tiers
 * Returns active public tiers
 * for an event.
 */
router.get(
  '/events/:slug/tiers',
  publicEventsLimiter,
  eventController.getPublicEventTiers
);

/**
 * GET /api/public/events/:slug
 * Returns base information
 * for a public event.
 */
router.get(
  '/events/:slug',
  publicEventsLimiter,
  validateSchema(
    getPublicEventSlugParamsSchema,
    'params'
  ),
  eventController.getPublicEventBySlug
);

/**
 * GET /api/v1/embed/:eventSlug
 * Returns all data required by
 * the public event map embed.
 */
router.get(
  '/embed/:eventSlug',
  eventEmbedLimiter,
  validateSchema(
    getEventEmbedParamsSchema,
    'params'
  ),
  validateSchema(
    getEventEmbedQuerySchema,
    'query'
  ),
  eventController.getEventEmbed
);

export default router;