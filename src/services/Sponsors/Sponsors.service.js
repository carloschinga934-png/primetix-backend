import { connectDB } from '../../config/db.js';

import {
  LIST_PUBLIC_SPONSORS,
} from '../../database/queries/sponsorsQueries.js';

/**
 * Returns the public sponsors displayed on the landing page.
 */
export async function listSponsors() {
  const pool = await connectDB();

  const result =
    await LIST_PUBLIC_SPONSORS(pool);

  return {
    data: result.recordset.map(
      (row) => ({
        value: row.value,
      })
    ),
  };
}