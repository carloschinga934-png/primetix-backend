import sql from 'mssql';

import {
  connectDB,
} from '../../config/db.js';

/**
 * Returns a published venue by its unique slug.
 *
 * Only public venues are returned:
 *
 * IsPublished = 1
 * IsDeleted = 0
 */
export async function GET_PUBLIC_VENUE_BY_SLUG(
  slug
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'slug',
    sql.NVarChar(100),
    slug
  );

  return request.query(`
    SELECT TOP 1
      v.Id,
      v.Slug,
      v.Name,
      v.Description,

      v.City,
      v.Department,
      v.Municipality,
      v.AddressLine,
      v.CountryCode,

      v.IsPublished,
      v.PublishedAt,

      v.CreatedAt,
      v.UpdatedAt

    FROM dbo.Venues v

    WHERE
      v.Slug = @slug
      AND v.IsPublished = 1
      AND v.IsDeleted = 0;
  `);
}

/**
 * Returns upcoming public events
 * belonging to a venue.
 *
 * Public visibility follows the same
 * core rules already used by the
 * public event catalog:
 *
 * - event not deleted
 * - event in catalog
 * - status on_sale
 * - event has not started yet
 */
export async function GET_PUBLIC_UPCOMING_EVENTS_BY_VENUE(
  venueId
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'venueId',
    sql.UniqueIdentifier,
    venueId
  );

  return request.query(`
    SELECT
      e.Id,
      e.Slug,
      e.Name,
      e.Description,
      e.Tagline,

      e.StartsAt,
      e.EndsAt,

      e.City,
      e.AddressLine,

      e.CoverImageUrl,

      e.MinPriceCents,
      e.MaxPriceCents,

      c.Id AS CategoryId,
      c.Code AS CategoryCode,
      c.Name AS CategoryName,
      c.Color AS CategoryColor,

      cur.Code AS CurrencyCode,
      cur.Symbol AS CurrencySymbol,

      es.Code AS StatusCode,
      es.Name AS StatusName

    FROM dbo.Events e

    INNER JOIN dbo.EventStatuses es
      ON es.Id = e.EventStatusId

    LEFT JOIN dbo.Categories c
      ON c.Id = e.CategoryId

    LEFT JOIN dbo.Currencies cur
      ON cur.Id = e.CurrencyId

    WHERE
      e.VenueId = @venueId
      AND e.IsDeleted = 0
      AND e.InCatalog = 1
      AND es.Code = N'on_sale'
      AND e.StartsAt >= SYSUTCDATETIME()

    ORDER BY
      e.StartsAt ASC;
  `);
}
/**
 * Returns all published venues for the
 * public venues directory.
 */
export async function GET_PUBLIC_VENUES() {
  const pool =
    await connectDB();

  return pool.request().query(`
    SELECT
      v.Id,
      v.Slug,
      v.Name,
      v.Description,

      v.City,
      v.Department,
      v.Municipality,
      v.AddressLine,
      v.CountryCode,

      v.PublishedAt

    FROM dbo.Venues v

    WHERE
      v.IsPublished = 1
      AND v.IsDeleted = 0
      AND v.Department IS NOT NULL
      AND v.Municipality IS NOT NULL
      AND LTRIM(RTRIM(v.Department)) <> N''
      AND LTRIM(RTRIM(v.Municipality)) <> N''

    ORDER BY
      v.Name ASC;
  `);
}