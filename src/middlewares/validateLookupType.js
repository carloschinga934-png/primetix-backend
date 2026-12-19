const validLookupTypes = new Set([
  'currencies',
  'event-statuses',
  'order-statuses',
  'section-types',
  'decoration-kinds',
  'categories',
  'roles',
]);

/**
 * Normalizes a lookup type received from the URL.
 */
function normalizeLookupType(value) {
  return decodeURIComponent(String(value ?? ''))
    .trim()
    .toLowerCase()
    .replace(/[‐-‒–—―]/g, '-');
}

/**
 * Validates the public lookup type.
 */
export function validateLookupType(req, res, next) {
  const rawType = req.params.type;
  const lookupType = normalizeLookupType(rawType);

  console.log('LOOKUP TYPE:', {
    rawType: JSON.stringify(rawType),
    normalizedType: JSON.stringify(lookupType),
    isValid: validLookupTypes.has(lookupType),
  });

  if (!validLookupTypes.has(lookupType)) {
    const error = new Error('Invalid lookup type');

    error.status = 400;
    error.code = 'INVALID_LOOKUP';

    return next(error);
  }

  req.params.type = lookupType;

  return next();
}