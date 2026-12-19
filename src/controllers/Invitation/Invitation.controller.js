import * as invitationService from '../../services/Invitation/Invitation.service.js';

/**
 * POST /api/v1/admin/invitations
 *
 * Creates an invitation.
 */
export async function createInvitation(req, res, next) {
  try {
    const invitation = await invitationService.createInvitation({
      body: req.body,
      user: req.user,
    });

    return res.status(201).json(invitation);
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/v1/admin/invitations/:id
 *
 * Deletes an invitation.
 */
export async function deleteInvitation(req, res, next) {
  try {
    await invitationService.deleteInvitation({
      invitationId: req.params.id,
      user: req.user,
    });

    return res.sendStatus(204);
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/admin/invitations
 *
 * Returns a paginated invitation list.
 */
export async function listInvitations(req, res, next) {
  try {
    const result =
      await invitationService.listInvitations({
        query: req.query,
        user: req.user,
      });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
/**
 * PUT /api/v1/admin/invitations/:id
 *
 * Updates an invitation.
 */
export async function updateInvitation(req, res, next) {
  try {
    const invitation = await invitationService.updateInvitation({
      invitationId: req.params.id,
      body: req.body,
      user: req.user,
    });

    return res.status(200).json(invitation);
  } catch (error) {
    return next(error);
  }
}