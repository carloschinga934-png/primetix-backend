import sql from 'mssql';

import { connectDB } from '../../config/db.js';

/**
 * Inserts a new invitation.
 */
export async function INSERT_INVITATION({
  invitationId,
  eventId,
  identification,
  completeName,
  heAttended,
  createdBy,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'Id',
    sql.UniqueIdentifier,
    invitationId
  );

  request.input(
    'EventId',
    sql.UniqueIdentifier,
    eventId
  );

  request.input(
    'Identification',
    sql.NVarChar(100),
    identification
  );

  request.input(
    'CompleteName',
    sql.NVarChar(200),
    completeName
  );

  request.input(
    'HeAttended',
    sql.Bit,
    heAttended
  );

  request.input(
    'CreatedBy',
    sql.UniqueIdentifier,
    createdBy
  );

  return request.query(`
    INSERT INTO dbo.Invitations
    (
      Id,
      EventId,
      Identification,
      CompleteName,
      HeAttended,
      CreatedAt,
      CreatedBy
    )
    OUTPUT
      INSERTED.Id,
      INSERTED.EventId,
      INSERTED.Identification,
      INSERTED.CompleteName,
      INSERTED.HeAttended,
      INSERTED.CreatedAt,
      INSERTED.CreatedBy
    VALUES
    (
      @Id,
      @EventId,
      @Identification,
      @CompleteName,
      @HeAttended,
      SYSUTCDATETIME(),
      @CreatedBy
    );
  `);
}

/**
 * Deletes an invitation by ID.
 */
export async function DELETE_INVITATION(
  invitationId
) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'InvitationId',
    sql.UniqueIdentifier,
    invitationId
  );

  return request.query(`
    DELETE FROM dbo.Invitations
    WHERE Id = @InvitationId;
  `);
}

/**
 * Updates an invitation by ID.
 */
export async function UPDATE_INVITATION({
  invitationId,
  identification,
  completeName,
  heAttended,
  updatedBy,
  hasIdentification,
  hasCompleteName,
  hasHeAttended,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'InvitationId',
    sql.UniqueIdentifier,
    invitationId
  );

  request.input(
    'Identification',
    sql.NVarChar(100),
    identification
  );

  request.input(
    'CompleteName',
    sql.NVarChar(200),
    completeName
  );

  request.input(
    'HeAttended',
    sql.Bit,
    heAttended
  );

  request.input(
    'UpdatedBy',
    sql.UniqueIdentifier,
    updatedBy
  );

  request.input(
    'HasIdentification',
    sql.Bit,
    hasIdentification
  );

  request.input(
    'HasCompleteName',
    sql.Bit,
    hasCompleteName
  );

  request.input(
    'HasHeAttended',
    sql.Bit,
    hasHeAttended
  );

  return request.query(`
    UPDATE dbo.Invitations
    SET
      Identification =
        CASE
          WHEN @HasIdentification = 0
          THEN Identification
          ELSE @Identification
        END,

      CompleteName =
        CASE
          WHEN @HasCompleteName = 0
          THEN CompleteName
          ELSE @CompleteName
        END,

      HeAttended =
        CASE
          WHEN @HasHeAttended = 0
          THEN HeAttended
          ELSE @HeAttended
        END,

      UpdatedAt = SYSUTCDATETIME(),
      UpdatedBy = @UpdatedBy

    OUTPUT
      INSERTED.Id,
      INSERTED.EventId,
      INSERTED.Identification,
      INSERTED.CompleteName,
      INSERTED.HeAttended,
      INSERTED.CreatedAt,
      INSERTED.CreatedBy,
      INSERTED.UpdatedAt,
      INSERTED.UpdatedBy

    WHERE Id = @InvitationId;
  `);
}

/**
 * Returns a paginated invitation list.
 */
export async function LIST_INVITATIONS({
  offset,
  limit,
  eventId,
  heAttended,
  search,
}) {
  const pool = await connectDB();
  const request = pool.request();

  request.input(
    'Offset',
    sql.Int,
    offset
  );

  request.input(
    'Limit',
    sql.Int,
    limit
  );

  const whereConditions = [
    '1 = 1',
  ];

  if (eventId) {
    request.input(
      'EventId',
      sql.UniqueIdentifier,
      eventId
    );

    whereConditions.push(
      'i.EventId = @EventId'
    );
  }

  if (heAttended !== undefined) {
    request.input(
      'HeAttended',
      sql.Bit,
      heAttended
    );

    whereConditions.push(
      'i.HeAttended = @HeAttended'
    );
  }

  if (search) {
    request.input(
      'Search',
      sql.NVarChar(200),
      `%${search}%`
    );

    whereConditions.push(`
      (
        i.CompleteName LIKE @Search
        OR i.Identification LIKE @Search
      )
    `);
  }

  return request.query(`
    SELECT
      i.Id,
      i.EventId,
      i.Identification,
      i.CompleteName,
      i.HeAttended,
      i.CreatedAt,
      i.CreatedBy,
      i.UpdatedAt,
      i.UpdatedBy,

      COUNT(*) OVER() AS TotalCount

    FROM dbo.Invitations i

    WHERE
      ${whereConditions.join(
        '\n      AND '
      )}

    ORDER BY
      i.CreatedAt DESC

    OFFSET @Offset ROWS
    FETCH NEXT @Limit ROWS ONLY;
  `);
}