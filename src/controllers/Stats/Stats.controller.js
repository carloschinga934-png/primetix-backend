import * as statsService from '../../services/Stats/Stats.service.js';

/**
 * Returns public landing statistics.
 */
export async function getPublicStats(
  req,
  res,
  next
) {
  try {
    const result =
      await statsService.getPublicStats();

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}