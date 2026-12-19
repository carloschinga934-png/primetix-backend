import * as userService from '../../services/User/User.service.js';

/**
 * Creates a new admin user.
 */
export async function createUser(req, res, next) {
  try {
    const result = await userService.createUser({
      body: req.body,
    });

    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns a paginated admin user list.
 */
export async function listUsers(req, res, next) {
  try {
    const result = await userService.listUsers(
      req.listQuery
    );

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns a single admin user by ID.
 */
export async function getUserById(req, res, next) {
  try {
    const result = await userService.getUserById(
      req.params.id
    );

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Updates an existing admin user.
 */
export async function updateUser(req, res, next) {
  try {
    const result = await userService.updateUser({
      userId: req.params.id,
      body: req.body,
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Enables or disables an admin user.
 */
export async function toggleUserStatus(req, res, next) {
  try {
    const result = await userService.toggleUserStatus({
      userId: req.params.id,
      isActive: req.body.isActive,
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Updates an admin user password.
 */
export async function updateUserPassword(req, res, next) {
  try {
    const result = await userService.updateUserPassword({
      userId: req.params.id,
      password: req.body.password,
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

/**
 * Soft-deletes an admin user.
 */
export async function deleteUser(req, res, next) {
  try {
    await userService.deleteUser({
      userId: req.params.id,
      currentUser: req.user,
    });

    return res.sendStatus(204);
  } catch (error) {
    return next(error);
  }
}

/**
 * Returns the list of active roles.
 */
export async function listRoles(req, res, next) {
  try {
    const result = await userService.listRoles();

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}