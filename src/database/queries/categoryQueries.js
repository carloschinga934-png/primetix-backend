export async function LIST_PUBLIC_CATEGORIES(pool) {
  return pool.request().query(`
    SELECT
      Id,
      Code,
      Name
    FROM dbo.Categories
    WHERE IsActive = 1
    ORDER BY Id ASC;
  `);
}