import { connectDB } from '../../config/db.js';

/**
 * Returns the SQL query associated
 * with a lookup type.
 */
function getLookupQuery(type) {
  const queryByType = {
    currencies: `
      SELECT
        Code AS code,
        Symbol AS symbol,
        Name AS name,
        DecimalPlaces AS decimalPlaces
      FROM dbo.Currencies
      WHERE IsActive = 1
      ORDER BY SortOrder ASC, Id ASC;
    `,

    'event-statuses': `
      SELECT
        Code AS code,
        Name AS name,
        Description AS description,
        IsTerminal AS isTerminal
      FROM dbo.EventStatuses
      WHERE IsActive = 1
      ORDER BY SortOrder ASC, Id ASC;
    `,

    'order-statuses': `
      SELECT
        Code AS code,
        Name AS name,
        Description AS description,
        IsTerminal AS isTerminal
      FROM dbo.OrderStatuses
      WHERE IsActive = 1
      ORDER BY SortOrder ASC, Id ASC;
    `,

    'section-types': `
      SELECT
        Code AS code,
        Name AS name,
        Description AS description
      FROM dbo.SectionTypes
      WHERE IsActive = 1
      ORDER BY SortOrder ASC, Id ASC;
    `,

    'decoration-kinds': `
      SELECT
        Code AS code,
        Name AS name,
        DefaultWidth AS defaultWidth,
        DefaultHeight AS defaultHeight,
        DefaultColor AS defaultColor,
        BorderStyle AS borderStyle,
        DefaultLabel AS defaultLabel,
        IconSvg AS iconSvg
      FROM dbo.DecorationKinds
      WHERE IsActive = 1
      ORDER BY SortOrder ASC, Id ASC;
    `,

    categories: `
      SELECT
        Code AS code,
        Name AS name,
        Slug AS slug,
        IconSvg AS iconSvg,
        Color AS color,
        Description AS description
      FROM dbo.Categories
      WHERE IsActive = 1
      ORDER BY SortOrder ASC, Id ASC;
    `,

    roles: `
      SELECT
        Code AS code,
        Name AS name,
        Description AS description
      FROM dbo.Roles
      WHERE IsActive = 1
      ORDER BY Id ASC;
    `,
  };

  return queryByType[type] ?? null;
}

/**
 * Executes a lookup query.
 */
export async function GET_LOOKUP(type) {
  const query =
    getLookupQuery(type);

  if (!query) {
    return null;
  }

  const pool =
    await connectDB();

  const request =
    pool.request();

  return request.query(query);
}