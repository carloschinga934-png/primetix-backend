import { randomUUID } from 'crypto';

import {
  DELETE_INVITATION,
  INSERT_INVITATION,
  LIST_INVITATIONS,
  UPDATE_INVITATION,
} from '../../database/queries/invitationQueries.js';

/**
 * Maps an invitation database row
 * to the API response format.
 */
function mapInvitation(invitation) {
  return {
    id: invitation.Id,

    eventId:
      invitation.EventId,

    identification:
      invitation.Identification ??
      null,

    completeName:
      invitation.CompleteName,

    heAttended:
      Boolean(
        invitation.HeAttended
      ),

    createdAt:
      invitation.CreatedAt,

    createdBy:
      invitation.CreatedBy ??
      null,

    updatedAt:
      invitation.UpdatedAt ??
      null,

    updatedBy:
      invitation.UpdatedBy ??
      null,
  };
}

/**
 * Creates the duplicate invitation error.
 */
function createDuplicateInvitationError() {
  const error = new Error(
    'An invitation with this identification already exists for this event'
  );

  error.status = 409;
  error.code =
    'INVITATION_ALREADY_EXISTS';

  return error;
}

/**
 * Creates the invitation not-found error.
 */
function createInvitationNotFoundError() {
  const error = new Error(
    'Invitation not found'
  );

  error.status = 404;
  error.code = 'NOT_FOUND';

  return error;
}

/**
 * Creates an invitation.
 */
export async function createInvitation({
  body,
  user,
}) {
  const invitationId =
    randomUUID();

  const identification =
    body.identification?.trim() ||
    null;

  const completeName =
    body.completeName.trim();

  const heAttended =
    body.heAttended ?? false;

  const createdBy =
    user?.id ?? null;

  try {
    const result =
      await INSERT_INVITATION({
        invitationId,
        eventId: body.eventId,
        identification,
        completeName,
        heAttended,
        createdBy,
      });

    const invitation =
      result.recordset?.[0];

    return mapInvitation(
      invitation
    );
  } catch (error) {
    if (
      error.number === 2601 ||
      error.number === 2627
    ) {
      throw createDuplicateInvitationError();
    }

    throw error;
  }
}

/**
 * Deletes an invitation by ID.
 */
export async function deleteInvitation({
  invitationId,
}) {
  const result =
    await DELETE_INVITATION(
      invitationId
    );

  const affectedRows =
    result.rowsAffected?.[0] ?? 0;

  if (affectedRows !== 1) {
    throw createInvitationNotFoundError();
  }

  return {
    deleted: true,
  };
}

/**
 * Updates an invitation by ID.
 */
export async function updateInvitation({
  invitationId,
  body,
  user,
}) {
  const hasIdentification =
    body.identification !== undefined;

  const hasCompleteName =
    body.completeName !== undefined;

  const hasHeAttended =
    body.heAttended !== undefined;

  const identification =
    hasIdentification
      ? body.identification?.trim() ||
        null
      : null;

  const completeName =
    hasCompleteName
      ? body.completeName.trim()
      : null;

  const heAttended =
    hasHeAttended
      ? body.heAttended
      : null;

  const updatedBy =
    user?.id ?? null;

  try {
    const result =
      await UPDATE_INVITATION({
        invitationId,
        identification,
        completeName,
        heAttended,
        updatedBy,

        hasIdentification,
        hasCompleteName,
        hasHeAttended,
      });

    const invitation =
      result.recordset?.[0];

    if (!invitation) {
      throw createInvitationNotFoundError();
    }

    return mapInvitation(
      invitation
    );
  } catch (error) {
    if (
      error.number === 2601 ||
      error.number === 2627
    ) {
      throw createDuplicateInvitationError();
    }

    throw error;
  }
}

/**
 * Returns a paginated invitation list.
 */
export async function listInvitations({
  query,
}) {
  const page =
    Number(query.page) || 1;

  const limit =
    Number(query.limit) || 20;

  const offset =
    (page - 1) * limit;

  const filters =
    query.filter ?? {};

  let heAttended;

  if (
    filters.heAttended !== undefined
  ) {
    heAttended =
      filters.heAttended === true ||
      filters.heAttended === 'true';
  }

  const result =
    await LIST_INVITATIONS({
      offset,
      limit,

      eventId:
        filters.eventId ||
        null,

      heAttended,

      search:
        filters.search ||
        null,
    });

  const rows =
    result.recordset ?? [];

  const total =
    rows.length
      ? Number(
          rows[0].TotalCount
        )
      : 0;

  return {
    data:
      rows.map(
        mapInvitation
      ),

    meta: {
      page,
      limit,
      total,

      hasMore:
        offset +
          rows.length <
        total,
    },
  };
}