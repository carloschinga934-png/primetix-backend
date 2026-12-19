import sql from 'mssql';

import {
  connectDB,
} from '../../config/db.js';

const NEWS_SELECT = `
  SELECT
    n.Id AS id,
    n.Title AS title,
    n.Slug AS slug,
    n.SeoTitle AS seoTitle,
    n.ThumbnailUrl AS thumbnailUrl,
    n.CoverImageUrl AS coverImageUrl,
    n.Excerpt AS excerpt,
    n.Region AS region,
    n.Category AS category,
    n.Author AS author,
    n.ReadTime AS readTime,
    n.BodyJson AS bodyJson,
    n.RelatedEventsJson AS relatedEventsJson,
    n.KeywordsJson AS keywordsJson,
    n.IsFeatured AS featured,
    n.Status AS status,
    n.PublishedAt AS publishedAt,
    n.CreatedAt AS createdAt,
    n.UpdatedAt AS updatedAt,
    n.CreatedBy AS createdBy,
    n.UpdatedBy AS updatedBy
  FROM dbo.NewsArticles n
`;

export async function LIST_ADMIN_NEWS({
  status = null,
  search = null,
  limit = 50,
  offset = 0,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'status',
    sql.NVarChar(20),
    status ?? null
  );

  request.input(
    'search',
    sql.NVarChar(200),
    search || null
  );

  request.input(
    'limit',
    sql.Int,
    Number(limit)
  );

  request.input(
    'offset',
    sql.Int,
    Number(offset)
  );

  return request.query(`
    ${NEWS_SELECT}

    WHERE
      n.IsDeleted = 0

      AND (
        @status IS NULL
        OR n.Status = @status
      )

      AND (
        @search IS NULL
        OR n.Title LIKE '%' + @search + '%'
        OR n.Slug LIKE '%' + @search + '%'
        OR n.Excerpt LIKE '%' + @search + '%'
      )

    ORDER BY
      n.CreatedAt DESC,
      n.Id DESC

    OFFSET @offset ROWS
    FETCH NEXT @limit ROWS ONLY;
  `);
}

export async function GET_NEWS_BY_ID(
  id
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'id',
    sql.BigInt,
    id
  );

  return request.query(`
    ${NEWS_SELECT}

    WHERE
      n.Id = @id
      AND n.IsDeleted = 0;
  `);
}

export async function GET_NEWS_BY_SLUG(
  slug
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'slug',
    sql.NVarChar(300),
    slug
  );

  return request.query(`
    ${NEWS_SELECT}

    WHERE
      n.Slug = @slug
      AND n.IsDeleted = 0;
  `);
}

export async function GET_PUBLIC_NEWS_BY_SLUG(
  slug
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'slug',
    sql.NVarChar(300),
    slug
  );

  return request.query(`
    ${NEWS_SELECT}

    WHERE
      n.Slug = @slug
      AND n.Status = 'published'
      AND n.IsDeleted = 0
      AND n.PublishedAt IS NOT NULL
      AND n.PublishedAt <= SYSUTCDATETIME();
  `);
}

export async function LIST_PUBLIC_NEWS({
  category = null,
  region = null,
  featured = null,
  limit = 50,
  offset = 0,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'category',
    sql.NVarChar(100),
    category ?? null
  );

  request.input(
    'region',
    sql.NVarChar(100),
    region ?? null
  );

  request.input(
    'featured',
    sql.Bit,
    featured == null
      ? null
      : Boolean(featured)
  );

  request.input(
    'limit',
    sql.Int,
    Number(limit)
  );

  request.input(
    'offset',
    sql.Int,
    Number(offset)
  );

  return request.query(`
    ${NEWS_SELECT}

    WHERE
      n.Status = 'published'
      AND n.IsDeleted = 0
      AND n.PublishedAt IS NOT NULL
      AND n.PublishedAt <= SYSUTCDATETIME()

      AND (
        @category IS NULL
        OR n.Category = @category
      )

      AND (
        @region IS NULL
        OR n.Region = @region
      )

      AND (
        @featured IS NULL
        OR n.IsFeatured = @featured
      )

    ORDER BY
      n.PublishedAt DESC,
      n.Id DESC

    OFFSET @offset ROWS
    FETCH NEXT @limit ROWS ONLY;
  `);
}

export async function INSERT_NEWS({
  title,
  slug,
  seoTitle,
  thumbnailUrl,
  coverImageUrl,
  excerpt,
  region,
  category,
  author,
  readTime,
  bodyJson,
  relatedEventsJson,
  keywordsJson,
  featured,
  status,
  createdBy = null,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input('title', sql.NVarChar(250), title);
  request.input('slug', sql.NVarChar(300), slug);
  request.input('seoTitle', sql.NVarChar(250), seoTitle);
  request.input('thumbnailUrl', sql.NVarChar(1000), thumbnailUrl);
  request.input('coverImageUrl', sql.NVarChar(1000), coverImageUrl);
  request.input('excerpt', sql.NVarChar(1000), excerpt);
  request.input('region', sql.NVarChar(100), region);
  request.input('category', sql.NVarChar(100), category);
  request.input('author', sql.NVarChar(200), author);
  request.input('readTime', sql.NVarChar(50), readTime);
  request.input('bodyJson', sql.NVarChar(sql.MAX), bodyJson);
  request.input('relatedEventsJson', sql.NVarChar(sql.MAX), relatedEventsJson);
  request.input('keywordsJson', sql.NVarChar(sql.MAX), keywordsJson);
  request.input('featured', sql.Bit, Boolean(featured));
  request.input('status', sql.NVarChar(20), status);
  request.input('createdBy', sql.UniqueIdentifier, createdBy);

  return request.query(`
    INSERT INTO dbo.NewsArticles
    (
      Title,
      Slug,
      SeoTitle,
      ThumbnailUrl,
      CoverImageUrl,
      Excerpt,
      Region,
      Category,
      Author,
      ReadTime,
      BodyJson,
      RelatedEventsJson,
      KeywordsJson,
      IsFeatured,
      Status,
      PublishedAt,
      CreatedBy,
      UpdatedBy
    )
    OUTPUT INSERTED.Id AS id
    VALUES
    (
      @title,
      @slug,
      @seoTitle,
      @thumbnailUrl,
      @coverImageUrl,
      @excerpt,
      @region,
      @category,
      @author,
      @readTime,
      @bodyJson,
      @relatedEventsJson,
      @keywordsJson,
      @featured,
      @status,
      CASE
        WHEN @status = 'published'
        THEN SYSUTCDATETIME()
        ELSE NULL
      END,
      @createdBy,
      @createdBy
    );
  `);
}

export async function UPDATE_NEWS({
  id,
  title,
  slug,
  seoTitle,
  thumbnailUrl,
  coverImageUrl,
  excerpt,
  region,
  category,
  author,
  readTime,
  bodyJson,
  relatedEventsJson,
  keywordsJson,
  featured,
  status,
  updatedBy = null,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input('id', sql.BigInt, id);
  request.input('title', sql.NVarChar(250), title);
  request.input('slug', sql.NVarChar(300), slug);
  request.input('seoTitle', sql.NVarChar(250), seoTitle);
  request.input('thumbnailUrl', sql.NVarChar(1000), thumbnailUrl);
  request.input('coverImageUrl', sql.NVarChar(1000), coverImageUrl);
  request.input('excerpt', sql.NVarChar(1000), excerpt);
  request.input('region', sql.NVarChar(100), region);
  request.input('category', sql.NVarChar(100), category);
  request.input('author', sql.NVarChar(200), author);
  request.input('readTime', sql.NVarChar(50), readTime);
  request.input('bodyJson', sql.NVarChar(sql.MAX), bodyJson);
  request.input('relatedEventsJson', sql.NVarChar(sql.MAX), relatedEventsJson);
  request.input('keywordsJson', sql.NVarChar(sql.MAX), keywordsJson);
  request.input('featured', sql.Bit, Boolean(featured));
  request.input('status', sql.NVarChar(20), status);
  request.input('updatedBy', sql.UniqueIdentifier, updatedBy);

  return request.query(`
    UPDATE dbo.NewsArticles
    SET
      Title = @title,
      Slug = @slug,
      SeoTitle = @seoTitle,
      ThumbnailUrl = @thumbnailUrl,
      CoverImageUrl = @coverImageUrl,
      Excerpt = @excerpt,
      Region = @region,
      Category = @category,
      Author = @author,
      ReadTime = @readTime,
      BodyJson = @bodyJson,
      RelatedEventsJson = @relatedEventsJson,
      KeywordsJson = @keywordsJson,
      IsFeatured = @featured,
      Status = @status,

      PublishedAt =
        CASE
          WHEN @status = 'published'
            AND PublishedAt IS NULL
          THEN SYSUTCDATETIME()

          WHEN @status = 'draft'
          THEN NULL

          ELSE PublishedAt
        END,

      UpdatedAt = SYSUTCDATETIME(),
      UpdatedBy = @updatedBy

    WHERE
      Id = @id
      AND IsDeleted = 0;
  `);
}

export async function PUBLISH_NEWS({
  id,
  updatedBy = null,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'id',
    sql.BigInt,
    id
  );

  request.input(
    'updatedBy',
    sql.UniqueIdentifier,
    updatedBy
  );

  return request.query(`
    UPDATE dbo.NewsArticles
    SET
      Status = 'published',
      PublishedAt =
        COALESCE(
          PublishedAt,
          SYSUTCDATETIME()
        ),
      UpdatedAt = SYSUTCDATETIME(),
      UpdatedBy = @updatedBy

    WHERE
      Id = @id
      AND IsDeleted = 0;
  `);
}

export async function DELETE_NEWS({
  id,
  deletedBy = null,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'id',
    sql.BigInt,
    id
  );

  request.input(
    'deletedBy',
    sql.UniqueIdentifier,
    deletedBy
  );

  return request.query(`
    UPDATE dbo.NewsArticles
    SET
      IsDeleted = 1,
      DeletedAt = SYSUTCDATETIME(),
      DeletedBy = @deletedBy,
      UpdatedAt = SYSUTCDATETIME(),
      UpdatedBy = @deletedBy

    WHERE
      Id = @id
      AND IsDeleted = 0;
  `);
}