/**
 * Procesa parámetros comunes de endpoints de listado.
 *
 * Ejemplos:
 * ?page=2&limit=20
 * ?sort=-createdAt
 * ?filter[published]=true
 */
export function listQuery(options = {}) {
  const {
    allowedSortFields = [],
    allowedFilterFields = [],
    defaultSort = 'createdAt',
    defaultLimit = 20,
    maxLimit = 100,
  } = options;

  return (req, res, next) => {
    try {
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? defaultLimit);
      const sortParam = req.query.sort ?? defaultSort;

      const details = {};

      if (!Number.isInteger(page) || page < 1) {
        details.page = ['page debe ser un número entero mayor o igual a 1'];
      }

      if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > maxLimit
      ) {
        details.limit = [
          `limit debe ser un número entero entre 1 y ${maxLimit}`,
        ];
      }

      let sortField = defaultSort;
      let sortDirection = 'ASC';

      if (typeof sortParam === 'string' && sortParam.length > 0) {
        if (sortParam.startsWith('-')) {
          sortField = sortParam.slice(1);
          sortDirection = 'DESC';
        } else {
          sortField = sortParam;
          sortDirection = 'ASC';
        }
      }

      if (
        allowedSortFields.length > 0 &&
        !allowedSortFields.includes(sortField)
      ) {
        details.sort = [
          `sort debe ser uno de: ${allowedSortFields.join(', ')}`,
        ];
      }

      const filters = {};

      // Soporta req.query.filter cuando Express usa query parser extended.
      if (
        req.query.filter &&
        typeof req.query.filter === 'object' &&
        !Array.isArray(req.query.filter)
      ) {
        Object.assign(filters, req.query.filter);
      }

      // También soporta filter[campo] cuando llega como clave literal.
      Object.entries(req.query).forEach(([key, value]) => {
        const match = key.match(/^filter\[([^\]]+)\]$/);

        if (match) {
          filters[match[1]] = value;
        }
      });
      // También permite filtros directos:
// ?q=estadio
// ?published=false
// ?city=Guatemala
for (const field of allowedFilterFields) {
  if (
    req.query[field] !== undefined &&
    req.query[field] !== null &&
    req.query[field] !== ''
  ) {
    filters[field] = req.query[field];
  }
}

      const invalidFilters = Object.keys(filters).filter(
        (field) => !allowedFilterFields.includes(field)
      );

      if (invalidFilters.length > 0) {
        details.filter = invalidFilters.map(
          (field) => `El filtro "${field}" no está permitido`
        );
      }

      if (Object.keys(details).length > 0) {
        const error = new Error('Error de validación');
        error.status = 400;
        error.code = 'VALIDATION_ERROR';
        error.details = details;

        return next(error);
      }

      req.listQuery = {
        page,
        limit,
        offset: (page - 1) * limit,
        sort: {
          field: sortField,
          direction: sortDirection,
        },
        filters,
      };

      next();
    } catch (error) {
      next(error);
    }
  };
}