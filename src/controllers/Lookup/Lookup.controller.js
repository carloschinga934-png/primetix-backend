import * as lookupService from '../../services/Lookup/Lookup.service.js';

/**
 * Returns a public lookup by type.
 */
export async function getLookup(req, res, next) {
  try {
    const { type } = req.params;

    const result = await lookupService.getLookup(type);

    res.set({
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}