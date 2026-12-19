import {
  GET_PUBLIC_STATS,
} from '../../database/queries/statsQueries.js';

/**
 * Returns the public statistics
 * displayed on the landing page.
 */
export async function getPublicStats() {
  const result =
    await GET_PUBLIC_STATS();

  return {
    data: result.recordset.map(
      (row) => ({
        value: row.value,
        label: row.label,
      })
    ),
  };
}