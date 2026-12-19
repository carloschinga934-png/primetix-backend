import { connectDB } from '../../config/db.js';

/**
 * Returns the public statistics
 * displayed on the landing page.
 */
export async function GET_PUBLIC_STATS() {
  const pool = await connectDB();

  const request = pool.request();

  return request.query(`
    SELECT
      [value],
      [label]
    FROM (
      VALUES
        (N'10K', N'asistentes'),
        (N'100', N'eventos'),
        (N'2', N'países'),
        (N'98%', N'satisfacción')
    ) s([value], [label]);
  `);
}