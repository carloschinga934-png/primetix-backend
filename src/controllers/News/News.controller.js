import * as newsService
  from '../../services/News/News.service.js';

export async function listAdminNews(
  req,
  res,
  next
) {
  try {
    const result =
      await newsService.listAdminNews(
        req.query
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

export async function getNewsById(
  req,
  res,
  next
) {
  try {
    const result =
      await newsService.getNewsById(
        req.params.id
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

export async function createNews(
  req,
  res,
  next
) {
  try {
    const result =
      await newsService.createNews(
        req
      );

    return res
      .status(201)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

export async function updateNews(
  req,
  res,
  next
) {
  try {
    const result =
      await newsService.updateNews(
        req.params.id,
        req
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

export async function publishNews(
  req,
  res,
  next
) {
  try {
    const result =
      await newsService.publishNews(
        req.params.id,
        req
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}

export async function deleteNews(
  req,
  res,
  next
) {
  try {
    await newsService.deleteNews(
      req.params.id,
      req
    );

    return res
      .status(204)
      .send();
  } catch (error) {
    return next(error);
  }
}

export async function listPublicNews(
  req,
  res,
  next
) {
  try {
    const result =
      await newsService.listPublicNews(
        req.query
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    return next(error);
  }
}

export async function getPublicNewsBySlug(
  req,
  res,
  next
) {
  try {
    const result =
      await newsService.getPublicNewsBySlug(
        req.params.slug
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}