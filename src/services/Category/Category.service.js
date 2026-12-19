import { connectDB } from '../../config/db.js';

import {
  LIST_PUBLIC_CATEGORIES,
} from '../../database/queries/categoryQueries.js';

/**
 * Returns the active categories for the public landing page.
 */
export async function listCategories() {
  const pool = await connectDB();

  const result =
    await LIST_PUBLIC_CATEGORIES(pool);

  return {
    data: result.recordset.map(
      (row) => ({
        id: row.Id,
        code: row.Code,
        name: row.Name,
      })
    ),
  };
}