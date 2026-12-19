import {
  listSponsors,
} from '../../services/Sponsors/Sponsors.service.js';

/**
 * GET /api/public/sponsors
 */
export async function getSponsors(req, res, next) {
  try {
    const result =
      await listSponsors();

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}