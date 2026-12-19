import {
  listCategories,
} from '../../services/Category/Category.service.js';

/**
 * GET /api/public/categories
 */
export async function getCategories(
  req,
  res,
  next
) {
  try {
    const result =
      await listCategories();

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}