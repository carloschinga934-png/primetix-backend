/**
 * Construye la respuesta estándar de endpoints de listado.
 */
export function listResponse({
  data,
  total,
  page,
  limit,
}) {
  const normalizedTotal = Number(total) || 0;

  return {
    data,
    meta: {
      page,
      limit,
      total: normalizedTotal,
      hasMore: page * limit < normalizedTotal,
    },
  };
}