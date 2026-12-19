import { connectDB } from '../../config/db.js';

export async function LIST_PUBLIC_SPONSORS(pool) {
  return pool.request().query(`
    SELECT value
    FROM (
      VALUES
        (N'VOLTA'),
        (N'NEXUS'),
        (N'HYPERLOOP'),
        (N'KAOS')
    ) s([value]);
  `);
}