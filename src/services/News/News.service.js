import {
  LIST_ADMIN_NEWS,
  GET_NEWS_BY_ID,
  GET_NEWS_BY_SLUG,
  GET_PUBLIC_NEWS_BY_SLUG,
  LIST_PUBLIC_NEWS,
  INSERT_NEWS,
  UPDATE_NEWS,
  PUBLISH_NEWS,
  DELETE_NEWS,
} from '../../database/queries/newsQueries.js';

function createHttpError(
  message,
  status,
  code,
  details = null
) {
  const error = new Error(message);

  error.status = status;
  error.code = code;

  if (details) {
    error.details = details;
  }

  return error;
}

function normalizeNullableString(
  value
) {
  if (
    value === undefined ||
    value === null
  ) {
    return null;
  }

  const normalized =
    String(value).trim();

  return normalized || null;
}

function slugify(
  value
) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(
      /[\u0300-\u036f]/g,
      ''
    )
    .toLowerCase()
    .trim()
    .replace(
      /[^a-z0-9]+/g,
      '-'
    )
    .replace(
      /^-+|-+$/g,
      ''
    )
    .slice(0, 300);
}

function parseJsonArray(
  value
) {
  if (!value) {
    return [];
  }

  try {
    const parsed =
      JSON.parse(value);

    return Array.isArray(parsed)
      ? parsed
      : [];
  } catch {
    return [];
  }
}

function mapNewsArticle(
  row
) {
  return {
    id: String(row.id),

    title: row.title,
    slug: row.slug,

    seoTitle:
      row.seoTitle ?? null,

    thumbnailUrl:
      row.thumbnailUrl ?? null,

    coverImageUrl:
      row.coverImageUrl ?? null,

    excerpt:
      row.excerpt ?? null,

    region:
      row.region ?? null,

    category:
      row.category ?? null,

    author:
      row.author ?? null,

    readTime:
      row.readTime ?? null,

    body:
      parseJsonArray(
        row.bodyJson
      ),

    relatedEvents:
      parseJsonArray(
        row.relatedEventsJson
      ),

    keywords:
      parseJsonArray(
        row.keywordsJson
      ),

    featured:
      Boolean(row.featured),

    status:
      row.status,

    publishedAt:
      row.publishedAt ?? null,

    createdAt:
      row.createdAt,

    updatedAt:
      row.updatedAt,

    createdBy:
      row.createdBy ?? null,

    updatedBy:
      row.updatedBy ?? null,
  };
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getAdminUserId(
  req
) {
  const candidates = [
    req?.user?.id,
    req?.user?.userId,
    req?.user?.adminUserId,
  ];

  for (const candidate of candidates) {
    if (
      candidate &&
      UUID_PATTERN.test(
        String(candidate)
      )
    ) {
      return String(
        candidate
      );
    }
  }

  return null;
}

async function findNewsByIdOrFail(
  id
) {
  const result =
    await GET_NEWS_BY_ID(id);

  const row =
    result.recordset?.[0];

  if (!row) {
    throw createHttpError(
      'News article not found',
      404,
      'NEWS_NOT_FOUND'
    );
  }

  return row;
}

async function createUniqueSlug(
  requestedSlug,
  title,
  ignoreId = null
) {
  const base =
    slugify(
      requestedSlug || title
    );

  if (!base) {
    throw createHttpError(
      'A valid slug could not be generated',
      400,
      'NEWS_INVALID_SLUG'
    );
  }

  let candidate = base;
  let suffix = 2;

  while (true) {
    const result =
      await GET_NEWS_BY_SLUG(
        candidate
      );

    const existing =
      result.recordset?.[0];

    if (
      !existing ||
      (
        ignoreId !== null &&
        String(existing.id) ===
          String(ignoreId)
      )
    ) {
      return candidate;
    }

    const suffixText =
      `-${suffix}`;

    const maxBaseLength =
      300 -
      suffixText.length;

    candidate =
      `${base.slice(
        0,
        maxBaseLength
      )}${suffixText}`;

    suffix += 1;
  }
}

function validatePublishable(
  article
) {
  const missing = [];

  if (!article.title) {
    missing.push('title');
  }

  if (!article.slug) {
    missing.push('slug');
  }

  if (!article.excerpt) {
    missing.push('excerpt');
  }

  if (!article.thumbnailUrl) {
    missing.push(
      'thumbnailUrl'
    );
  }

  if (!article.coverImageUrl) {
    missing.push(
      'coverImageUrl'
    );
  }

  if (
    !Array.isArray(
      article.body
    ) ||
    article.body.length === 0
  ) {
    missing.push('body');
  }

  if (missing.length > 0) {
    throw createHttpError(
      'The news article is incomplete and cannot be published',
      400,
      'NEWS_NOT_PUBLISHABLE',
      {
        missingFields:
          missing,
      }
    );
  }
}

function buildDbPayload(
  article
) {
  return {
    title:
      article.title,

    slug:
      article.slug,

    seoTitle:
      normalizeNullableString(
        article.seoTitle
      ),

    thumbnailUrl:
      normalizeNullableString(
        article.thumbnailUrl
      ),

    coverImageUrl:
      normalizeNullableString(
        article.coverImageUrl
      ),

    excerpt:
      normalizeNullableString(
        article.excerpt
      ),

    region:
      normalizeNullableString(
        article.region
      ),

    category:
      normalizeNullableString(
        article.category
      ),

    author:
      normalizeNullableString(
        article.author
      ),

    readTime:
      normalizeNullableString(
        article.readTime
      ),

    bodyJson:
      JSON.stringify(
        article.body ?? []
      ),

    relatedEventsJson:
      JSON.stringify(
        article.relatedEvents ??
          []
      ),

    keywordsJson:
      JSON.stringify(
        article.keywords ?? []
      ),

    featured:
      Boolean(
        article.featured
      ),

    status:
      article.status ??
      'draft',
  };
}

export async function listAdminNews(
  query
) {
  const result =
    await LIST_ADMIN_NEWS(
      query
    );

  return {
    ok: true,
    data:
      result.recordset.map(
        mapNewsArticle
      ),
  };
}

export async function getNewsById(
  id
) {
  const row =
    await findNewsByIdOrFail(
      id
    );

  return mapNewsArticle(row);
}

export async function createNews(
  req
) {
  const body = req.body;

  const slug =
    await createUniqueSlug(
      body.slug,
      body.title
    );

  const article = {
    ...body,
    slug,
    body:
      body.body ?? [],
    relatedEvents:
      body.relatedEvents ??
      [],
    keywords:
      body.keywords ?? [],
    featured:
      body.featured ??
      false,
    status:
      body.status ??
      'draft',
  };

  if (
    article.status ===
    'published'
  ) {
    validatePublishable(
      article
    );
  }

  const result =
    await INSERT_NEWS({
      ...buildDbPayload(
        article
      ),
      createdBy:
        getAdminUserId(req),
    });

  const id =
    result.recordset?.[0]
      ?.id;

  return getNewsById(id);
}

export async function updateNews(
  id,
  req
) {
  const currentRow =
    await findNewsByIdOrFail(
      id
    );

  const current =
    mapNewsArticle(
      currentRow
    );

  const body = req.body;

  let slug =
    current.slug;

  if (
    body.slug !== undefined ||
    body.title !== undefined
  ) {
    slug =
      await createUniqueSlug(
        body.slug !== undefined
          ? body.slug
          : current.slug,
        body.title ??
          current.title,
        id
      );
  }

  const article = {
    ...current,
    ...body,
    slug,

    body:
      body.body !== undefined
        ? body.body
        : current.body,

    relatedEvents:
      body.relatedEvents !==
      undefined
        ? body.relatedEvents
        : current.relatedEvents,

    keywords:
      body.keywords !==
      undefined
        ? body.keywords
        : current.keywords,

    featured:
      body.featured !==
      undefined
        ? body.featured
        : current.featured,

    status:
      body.status ??
      current.status,
  };

  if (
    article.status ===
    'published'
  ) {
    validatePublishable(
      article
    );
  }

  await UPDATE_NEWS({
    id,
    ...buildDbPayload(
      article
    ),
    updatedBy:
      getAdminUserId(req),
  });

  return getNewsById(id);
}

export async function publishNews(
  id,
  req
) {
  const row =
    await findNewsByIdOrFail(
      id
    );

  const article =
    mapNewsArticle(row);

  validatePublishable(
    article
  );

  await PUBLISH_NEWS({
    id,
    updatedBy:
      getAdminUserId(req),
  });

  return getNewsById(id);
}

export async function deleteNews(
  id,
  req
) {
  await findNewsByIdOrFail(
    id
  );

  await DELETE_NEWS({
    id,
    deletedBy:
      getAdminUserId(req),
  });
}

export async function listPublicNews(
  query
) {
  const result =
    await LIST_PUBLIC_NEWS(
      query
    );

  return {
    ok: true,
    data:
      result.recordset.map(
        mapNewsArticle
      ),
  };
}

export async function getPublicNewsBySlug(
  slug
) {
  const result =
    await GET_PUBLIC_NEWS_BY_SLUG(
      slug
    );

  const row =
    result.recordset?.[0];

  if (!row) {
    throw createHttpError(
      'News article not found',
      404,
      'NEWS_NOT_FOUND'
    );
  }

  return mapNewsArticle(row);
}