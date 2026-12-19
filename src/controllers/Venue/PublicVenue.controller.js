import * as publicVenueService
  from '../../services/Venue/PublicVenue.service.js';
/**
 * GET
 * /api/v1/public/venues
 *
 * Returns all published venues.
 */
export async function getPublicVenues(
  req,
  res,
  next
) {
  try {
    const venues =
      await publicVenueService.getPublicVenues();

    return res
      .status(200)
      .json({
        ok: true,
        data: venues,
      });
  } catch (error) {
    return next(
      error
    );
  }
}
/**
 * GET
 * /api/v1/public/venues/:department/:municipality/:slug
 *
 * Returns one published venue using
 * its SEO-friendly public path.
 */
export async function getPublicVenue(
  req,
  res,
  next
) {
  try {
    const {
      department,
      municipality,
      slug,
    } = req.params;

    const venue =
      await publicVenueService.getPublicVenue({
        department,
        municipality,
        slug,
      });

    return res
      .status(200)
      .json({
        ok: true,
        data: venue,
      });
  } catch (error) {
    return next(
      error
    );
  }
}