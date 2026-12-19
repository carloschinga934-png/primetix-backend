import Joi from 'joi';

const STATUS_VALUES = [
  'draft',
  'published',
];

const bodySectionSchema = Joi.object({
  heading: Joi.string()
    .trim()
    .max(300)
    .allow('', null),

  paragraphs: Joi.array()
    .items(
      Joi.string()
        .trim()
        .min(1)
        .max(10000)
    )
    .min(1)
    .required(),
});

const titleSchema = Joi.string()
  .trim()
  .min(1)
  .max(250);

const slugSchema = Joi.string()
  .trim()
  .lowercase()
  .min(1)
  .max(300)
  .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const newsPayload = {
  title: titleSchema,

  slug: slugSchema,

  seoTitle: Joi.string()
    .trim()
    .max(250)
    .allow('', null),

  thumbnailUrl: Joi.string()
    .trim()
    .uri()
    .max(1000)
    .allow('', null),

  coverImageUrl: Joi.string()
    .trim()
    .uri()
    .max(1000)
    .allow('', null),

  excerpt: Joi.string()
    .trim()
    .max(1000)
    .allow('', null),

  region: Joi.string()
    .trim()
    .max(100)
    .allow('', null),

  category: Joi.string()
    .trim()
    .max(100)
    .allow('', null),

  author: Joi.string()
    .trim()
    .max(200)
    .allow('', null),

  readTime: Joi.string()
    .trim()
    .max(50)
    .allow('', null),

  body: Joi.array()
    .items(bodySectionSchema),

  relatedEvents: Joi.array()
    .items(
      Joi.string()
        .trim()
        .max(300)
    )
    .unique(),

  keywords: Joi.array()
    .items(
      Joi.string()
        .trim()
        .min(1)
        .max(100)
    )
    .unique(),

  featured: Joi.boolean(),

  status: Joi.string()
    .valid(...STATUS_VALUES),
};

export const createNewsSchema = Joi.object({
  ...newsPayload,

  title: titleSchema.required(),

  body: newsPayload.body
    .default([]),

  relatedEvents:
    newsPayload.relatedEvents
      .default([]),

  keywords:
    newsPayload.keywords
      .default([]),

  featured:
    newsPayload.featured
      .default(false),

  status:
    newsPayload.status
      .default('draft'),
});

export const updateNewsSchema = Joi.object({
  ...newsPayload,
})
  .min(1);

export const newsIdParamSchema = Joi.object({
  id: Joi.number()
    .integer()
    .positive()
    .required(),
});

export const newsSlugParamSchema = Joi.object({
  slug: Joi.string()
    .trim()
    .lowercase()
    .min(1)
    .max(300)
    .required(),
});

export const listAdminNewsQuerySchema =
  Joi.object({
    status: Joi.string()
      .valid(...STATUS_VALUES),

    search: Joi.string()
      .trim()
      .max(200)
      .allow(''),

    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(50),

    offset: Joi.number()
      .integer()
      .min(0)
      .default(0),
  });

export const listPublicNewsQuerySchema =
  Joi.object({
    category: Joi.string()
      .trim()
      .max(100),

    region: Joi.string()
      .trim()
      .max(100),

    featured: Joi.boolean(),

    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(50),

    offset: Joi.number()
      .integer()
      .min(0)
      .default(0),
  });