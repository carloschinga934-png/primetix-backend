import * as venueService from '../../services/Venue/Venue.service.js';

/**
 * Creates a new venue.
 */
export async function createVenue(req, res, next) {
  try {
    const venue = await venueService.createVenue({
      body: req.body,
      user: req.user,
    });

    return res.status(201).json(venue);
  } catch (error) {
    return next(error);
  }
}

/**
 * Replaces the complete venue state.
 */
export async function updateVenue(req, res, next) {
  try {
    const venue = await venueService.updateVenue({
      venueId: req.params.id,
      body: req.body,
      user: req.user,
    });

    return res.status(200).json(venue);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns a complete venue by ID.
 */
export async function getVenueById(req, res, next) {
  try {
    const venue = await venueService.getVenueById(
      req.params.id
    );

    return res.status(200).json(venue);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns a paginated venue list.
 */
export async function listVenues(req, res, next) {
  try {
    const result = await venueService.listVenues(
      req.listQuery
    );

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Soft-deletes a venue.
 */
export async function deleteVenue(req, res, next) {
  try {
    await venueService.deleteVenue({
      venueId: req.params.id,
      user: req.user,
    });

    return res.sendStatus(204);
  } catch (error) {
    return next(error);
  }
}

/**
 * Publishes a venue.
 */
export async function publishVenue(req, res, next) {
  try {
    const result = await venueService.publishVenue({
      venueId: req.params.id,
      user: req.user,
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns a published venue to draft state.
 *
 * PublishedAt and PublishedById are kept
 * unchanged for audit purposes.
 */
export async function unpublishVenue(req, res, next) {
  try {
    const result = await venueService.unpublishVenue({
      venueId: req.params.id,
      user: req.user,
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}