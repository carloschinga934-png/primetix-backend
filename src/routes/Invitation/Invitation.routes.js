import { Router } from 'express';

import * as invitationController
  from '../../controllers/Invitation/Invitation.controller.js';

import { auth }
  from '../../middlewares/auth.js';

import { requirePermission }
  from '../../middlewares/permissions.js';

import { validateSchema }
  from '../../middlewares/validate.js';

import { listQuery }
  from '../../middlewares/listQuery.js';

import {
  createInvitationSchema,
  updateInvitationSchema,
  getInvitationByIdSchema,
} from '../../validations/Invitation.validation.js';

const router = Router();

/* =========================================================
 * INVITATIONS / GUESTS
 * ======================================================= */

/**
 * POST /api/v1/admin/invitations
 *
 * Creates an invitation.
 *
 * Permission:
 * guests.create
 */
router.post(
  '/invitations',
  auth,
  requirePermission(
    'guests',
    'create'
  ),
  validateSchema(
    createInvitationSchema,
    'body'
  ),
  invitationController.createInvitation
);

/**
 * GET /api/v1/admin/invitations
 *
 * Returns a paginated invitation list.
 *
 * Permission:
 * guests.read
 */
router.get(
  '/invitations',
  auth,
  requirePermission(
    'guests',
    'read'
  ),
  listQuery({
    allowedSortFields: [
      'createdAt',
      'updatedAt',
      'completeName',
      'identification',
    ],

    allowedFilterFields: [
      'eventId',
      'heAttended',
      'search',
    ],

    defaultSort: '-createdAt',
    maxLimit: 100,
  }),
  invitationController.listInvitations
);

/**
 * PUT /api/v1/admin/invitations/:id
 *
 * Updates an invitation.
 *
 * Permission:
 * guests.update
 */
router.put(
  '/invitations/:id',
  auth,
  requirePermission(
    'guests',
    'update'
  ),
  validateSchema(
    getInvitationByIdSchema,
    'params'
  ),
  validateSchema(
    updateInvitationSchema,
    'body'
  ),
  invitationController.updateInvitation
);

/**
 * DELETE /api/v1/admin/invitations/:id
 *
 * Deletes an invitation.
 *
 * Permission:
 * guests.delete
 */
router.delete(
  '/invitations/:id',
  auth,
  requirePermission(
    'guests',
    'delete'
  ),
  validateSchema(
    getInvitationByIdSchema,
    'params'
  ),
  invitationController.deleteInvitation
);

export default router;