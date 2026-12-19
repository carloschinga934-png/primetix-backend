import {
  Router,
} from 'express';

import rateLimit
  from 'express-rate-limit';

import {
  getPublicVenue,
  getPublicVenues,
} from '../../controllers/Venue/PublicVenue.controller.js';

const router =
  Router();

/**
 * Public venue rate limiter.
 *
 * Same general protection pattern used
 * by the public event API.
 */
const publicVenuesLimiter =
  rateLimit({
    windowMs:
      60 * 1000,

    max:
      120,

    standardHeaders:
      true,

    legacyHeaders:
      false,
  });

/**
 * Valid URL segment used by:
 *
 * department
 * municipality
 * slug
 *
 * Examples:
 *
 * guatemala
 * ciudad-de-guatemala
 * estadio-luna-park
 */
const SEO_SEGMENT_REGEX =
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Validates the SEO route parameters.
 */
function validatePublicVenueParams(
  req,
  res,
  next
) {
  const {
    department,
    municipality,
    slug,
  } = req.params;

  const values = [
    department,
    municipality,
    slug,
  ];

  const valid =
    values.every(
      (value) =>
        typeof value ===
          'string' &&
        value.length >= 1 &&
        value.length <= 120 &&
        SEO_SEGMENT_REGEX.test(
          value
        )
    );

  if (!valid) {
    const error =
      new Error(
        'Invalid venue URL'
      );

    error.status =
      400;

    error.code =
      'VALIDATION_ERROR';

    return next(
      error
    );
  }

  return next();
}

/**
 * GET
 * /api/v1/public/venues
 *
 * Public directory of published venues.
 */
router.get(
  '/public/venues',
  publicVenuesLimiter,
  getPublicVenues
);
/**
 * GET
 *
 * /api/v1/public/venues/:department/:municipality/:slug
 *
 * Example:
 *
 * /api/v1/public/venues/
 * guatemala/
 * guatemala/
 * estadio-luna-park
 */
router.get(
  '/public/venues/:department/:municipality/:slug',
  publicVenuesLimiter,
  validatePublicVenueParams,
  getPublicVenue
);

export default router;