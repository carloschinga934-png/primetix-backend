import sql from 'mssql';

import {
  connectDB,
} from '../../config/db.js';

/* =========================================================
 * HELPERS
 * ======================================================= */

/**
 * Gets one active customer by Auth0 subject.
 */
export async function GET_CUSTOMER_BY_AUTH0_SUBJECT(
  auth0Subject,
  transaction = null
) {
  const pool =
    transaction ??
    await connectDB();

  const request =
    pool.request();

  request.input(
    'auth0Subject',
    sql.NVarChar(200),
    auth0Subject
  );

  const result =
    await request.query(`
      SELECT TOP (1)
        c.Id AS id,
        c.Email AS email,
        c.FullName AS fullName,
        c.Auth0Subject AS auth0Subject

      FROM dbo.Customers c

      WHERE
        c.Auth0Subject = @auth0Subject
        AND c.IsDeleted = 0;
    `);

  return result.recordset[0] ?? null;
}

/**
 * Gets one active customer by email.
 */
export async function GET_CUSTOMER_BY_EMAIL(
  email,
  transaction = null
) {
  const pool =
    transaction ??
    await connectDB();

  const request =
    pool.request();

  request.input(
    'email',
    sql.NVarChar(255),
    email
  );

  const result =
    await request.query(`
      SELECT TOP (1)
        c.Id AS id,
        c.Email AS email,
        c.FullName AS fullName,
        c.Auth0Subject AS auth0Subject

      FROM dbo.Customers c

      WHERE
        LOWER(c.Email) = LOWER(@email)
        AND c.IsDeleted = 0

      ORDER BY
        c.CreatedAt ASC;
    `);

  return result.recordset[0] ?? null;
}

/* =========================================================
 * OWNERSHIP
 * ======================================================= */

/**
 * Returns one ticket only when the ticket
 * currently belongs to the authenticated customer.
 *
 * Tickets.CustomerId is authoritative for
 * current ticket ownership.
 *
 * Orders.CustomerId must NOT be used for
 * current ownership because the Order remains
 * associated with the original purchaser after
 * a ticket transfer.
 */
export async function GET_OWNED_TICKET(
  ticketId,
  auth0Subject
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'ticketId',
    sql.UniqueIdentifier,
    ticketId
  );

  request.input(
    'auth0Subject',
    sql.NVarChar(200),
    auth0Subject
  );

  const result =
    await request.query(`
      SELECT TOP (1)

        t.Id AS id,

        t.CustomerId AS customerId,

        t.QRCode AS ticketCode,

        t.Status AS status,

        t.EventId AS eventId,

        e.Name AS eventName,

        e.Slug AS eventSlug,

        t.TierId AS tierId,

        t.TierNameSnapshot AS tierName,

        t.LocalityId AS localityId,

        l.Name AS localityName,

        t.SectionId AS sectionId,

        t.SectionNameSnapshot AS sectionName,

        t.SeatLabel AS seatLabel,

        t.RowLabel AS rowLabel,

        t.ColLabel AS colLabel,

        t.OrderId AS orderId,

        o.Code AS orderCode,

        c.Id AS ownerCustomerId,

        c.Email AS ownerEmail,

        c.FullName AS ownerName,

        c.Auth0Subject AS ownerAuth0Subject

      FROM dbo.Tickets t

      INNER JOIN dbo.Customers c
        ON c.Id = t.CustomerId

      INNER JOIN dbo.Events e
        ON e.Id = t.EventId

      INNER JOIN dbo.Orders o
        ON o.Id = t.OrderId

      LEFT JOIN dbo.Localities l
        ON l.Id = t.LocalityId

      WHERE
        t.Id = @ticketId
        AND t.IsDeleted = 0
        AND c.IsDeleted = 0
        AND c.Auth0Subject = @auth0Subject;
    `);

  return result.recordset[0] ?? null;
}

/* =========================================================
 * EXPIRE STALE TRANSFERS
 * ======================================================= */

/**
 * Converts expired pending transfers into
 * the explicit "expired" state.
 *
 * TicketTransfers CHECK constraints allow:
 *
 * pending
 * completed
 * cancelled
 * expired
 */
export async function EXPIRE_STALE_TRANSFERS_FOR_TICKET(
  ticketId,
  transaction = null
) {
  const pool =
    transaction ??
    await connectDB();

  const request =
    pool.request();

  request.input(
    'ticketId',
    sql.UniqueIdentifier,
    ticketId
  );

  const result =
    await request.query(`
      UPDATE dbo.TicketTransfers

      SET
        Status = 'expired',
        CompletedAt = NULL,
        CancelledAt = NULL

      OUTPUT
        inserted.Id AS id,
        inserted.TicketId AS ticketId,
        inserted.Status AS status,
        inserted.ExpiresAt AS expiresAt

      WHERE
        TicketId = @ticketId
        AND Status = 'pending'
        AND ExpiresAt IS NOT NULL
        AND ExpiresAt <= SYSUTCDATETIME();
    `);

  return result.recordset;
}

/* =========================================================
 * ACTIVE TRANSFER
 * ======================================================= */

/**
 * Returns an active pending transfer for a ticket.
 */
export async function GET_ACTIVE_TRANSFER_BY_TICKET_ID(
  ticketId,
  transaction = null
) {
  const pool =
    transaction ??
    await connectDB();

  const request =
    pool.request();

  request.input(
    'ticketId',
    sql.UniqueIdentifier,
    ticketId
  );

  const result =
    await request.query(`
      SELECT TOP (1)

        tt.Id AS id,

        tt.TicketId AS ticketId,

        tt.SenderUserId AS senderUserId,

        tt.SenderEmail AS senderEmail,

        tt.RecipientEmail AS recipientEmail,

        tt.RecipientName AS recipientName,

        tt.Status AS status,

        tt.CreatedAt AS createdAt,

        tt.CompletedAt AS completedAt,

        tt.CancelledAt AS cancelledAt,

        tt.ExpiresAt AS expiresAt,

        tt.Notes AS notes

      FROM dbo.TicketTransfers tt

      WHERE
        tt.TicketId = @ticketId
        AND tt.Status = 'pending'
        AND (
          tt.ExpiresAt IS NULL
          OR tt.ExpiresAt > SYSUTCDATETIME()
        )

      ORDER BY
        tt.CreatedAt DESC;
    `);

  return result.recordset[0] ?? null;
}

/* =========================================================
 * CREATE TRANSFER
 * ======================================================= */

/**
 * Creates a pending ticket transfer.
 *
 * The transaction:
 *
 * 1. Locks the ticket.
 * 2. Expires stale pending transfers.
 * 3. Verifies there is no active pending transfer.
 * 4. Creates the new transfer.
 *
 * This avoids the normal race condition where
 * two requests could both pass an external
 * "does a transfer exist?" check.
 */
export async function CREATE_TICKET_TRANSFER({
  ticketId,
  senderUserId,
  senderEmail,
  recipientEmail,
  recipientName = null,
  expiresAt = null,
  notes = null,
}) {
  const pool =
    await connectDB();

  const transaction =
    new sql.Transaction(pool);

  await transaction.begin(
    sql.ISOLATION_LEVEL.SERIALIZABLE
  );

  try {
    /*
     * Lock the ticket row first.
     *
     * Concurrent transfer creation for the same
     * ticket will therefore be serialized.
     */
    const ticketRequest =
      new sql.Request(transaction);

    ticketRequest.input(
      'ticketId',
      sql.UniqueIdentifier,
      ticketId
    );

    ticketRequest.input(
      'senderUserId',
      sql.NVarChar(200),
      senderUserId
    );

    const ticketResult =
      await ticketRequest.query(`
        SELECT TOP (1)
          t.Id AS ticketId,
          t.CustomerId AS customerId,
          t.Status AS ticketStatus,
          c.Auth0Subject AS ownerAuth0Subject

        FROM dbo.Tickets t WITH (
          UPDLOCK,
          HOLDLOCK
        )

        INNER JOIN dbo.Customers c
          ON c.Id = t.CustomerId

        WHERE
          t.Id = @ticketId
          AND t.IsDeleted = 0
          AND c.IsDeleted = 0;
      `);

    const ticket =
      ticketResult.recordset[0];

    if (!ticket) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'TICKET_NOT_FOUND',
      };
    }

    if (
      String(
        ticket.ownerAuth0Subject ?? ''
      ) !== String(
        senderUserId ?? ''
      )
    ) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'TICKET_NOT_OWNED_BY_SENDER',
      };
    }

    if (
      ticket.ticketStatus !== 'issued'
    ) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'TICKET_NOT_TRANSFERABLE',
      };
    }

    /*
     * Expire previous stale transfers.
     */
    const expireRequest =
      new sql.Request(transaction);

    expireRequest.input(
      'ticketId',
      sql.UniqueIdentifier,
      ticketId
    );

    await expireRequest.query(`
      UPDATE dbo.TicketTransfers

      SET
        Status = 'expired',
        CompletedAt = NULL,
        CancelledAt = NULL

      WHERE
        TicketId = @ticketId
        AND Status = 'pending'
        AND ExpiresAt IS NOT NULL
        AND ExpiresAt <= SYSUTCDATETIME();
    `);

    /*
     * Lock the active-transfer range.
     */
    const activeRequest =
      new sql.Request(transaction);

    activeRequest.input(
      'ticketId',
      sql.UniqueIdentifier,
      ticketId
    );

    const activeResult =
      await activeRequest.query(`
        SELECT TOP (1)
          tt.Id AS id

        FROM dbo.TicketTransfers tt WITH (
          UPDLOCK,
          HOLDLOCK
        )

        WHERE
          tt.TicketId = @ticketId
          AND tt.Status = 'pending'
          AND (
            tt.ExpiresAt IS NULL
            OR tt.ExpiresAt > SYSUTCDATETIME()
          )

        ORDER BY
          tt.CreatedAt DESC;
      `);

    if (
      activeResult.recordset.length > 0
    ) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'ACTIVE_TRANSFER_EXISTS',
        transferId:
          activeResult.recordset[0].id,
      };
    }

    const createRequest =
      new sql.Request(transaction);

    createRequest.input(
      'ticketId',
      sql.UniqueIdentifier,
      ticketId
    );

    /*
     * TicketTransfers.SenderUserId is currently
     * NVARCHAR in the real schema.
     *
     * Auth0Subject itself is NVARCHAR(200).
     */
    createRequest.input(
      'senderUserId',
      sql.NVarChar(200),
      senderUserId
    );

    createRequest.input(
      'senderEmail',
      sql.NVarChar(255),
      senderEmail
    );

    createRequest.input(
      'recipientEmail',
      sql.NVarChar(255),
      recipientEmail
    );

    createRequest.input(
      'recipientName',
      sql.NVarChar(255),
      recipientName || null
    );

    createRequest.input(
      'expiresAt',
      sql.DateTime2,
      expiresAt || null
    );

    createRequest.input(
      'notes',
      sql.NVarChar(500),
      notes || null
    );

    const result =
      await createRequest.query(`
        INSERT INTO dbo.TicketTransfers (
          Id,
          TicketId,
          SenderUserId,
          SenderEmail,
          RecipientEmail,
          RecipientName,
          Status,
          CreatedAt,
          CompletedAt,
          CancelledAt,
          ExpiresAt,
          Notes
        )

        OUTPUT
          inserted.Id AS id,
          inserted.TicketId AS ticketId,
          inserted.SenderUserId AS senderUserId,
          inserted.SenderEmail AS senderEmail,
          inserted.RecipientEmail AS recipientEmail,
          inserted.RecipientName AS recipientName,
          inserted.Status AS status,
          inserted.CreatedAt AS createdAt,
          inserted.CompletedAt AS completedAt,
          inserted.CancelledAt AS cancelledAt,
          inserted.ExpiresAt AS expiresAt,
          inserted.Notes AS notes

        VALUES (
          NEWID(),
          @ticketId,
          @senderUserId,
          @senderEmail,
          @recipientEmail,
          @recipientName,
          'pending',
          SYSUTCDATETIME(),
          NULL,
          NULL,
          @expiresAt,
          @notes
        );
      `);

    await transaction.commit();

    return {
      ok: true,
      transfer:
        result.recordset[0] ?? null,
    };
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {
      // Ignore rollback error.
    }

    throw error;
  }
}

/* =========================================================
 * LIST SENT TRANSFERS
 * ======================================================= */

/**
 * Lists transfers sent by authenticated customer.
 */
export async function LIST_SENT_TRANSFERS(
  auth0Subject
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'auth0Subject',
    sql.NVarChar(200),
    auth0Subject
  );

  return request.query(`
    SELECT

      tt.Id AS id,

      tt.TicketId AS ticketId,

      tt.SenderUserId AS senderUserId,

      tt.SenderEmail AS senderEmail,

      tt.RecipientEmail AS recipientEmail,

      tt.RecipientName AS recipientName,

      CASE
        WHEN
          tt.Status = 'pending'
          AND tt.ExpiresAt IS NOT NULL
          AND tt.ExpiresAt <= SYSUTCDATETIME()
        THEN 'expired'

        ELSE tt.Status
      END AS status,

      tt.CreatedAt AS createdAt,

      tt.CompletedAt AS completedAt,

      tt.CancelledAt AS cancelledAt,

      tt.ExpiresAt AS expiresAt,

      tt.Notes AS notes,

      t.QRCode AS ticketCode,

      t.Status AS ticketStatus,

      e.Id AS eventId,

      e.Name AS eventName,

      e.Slug AS eventSlug,

      eventCover.CoverUrl
        AS coverImageUrl,

      t.TierNameSnapshot
        AS tierName,

      l.Name AS localityName,

      t.SectionNameSnapshot
        AS sectionName,

      t.SeatLabel AS seatLabel,

      o.Code AS orderCode

    FROM dbo.TicketTransfers tt

    INNER JOIN dbo.Tickets t
      ON t.Id = tt.TicketId

    INNER JOIN dbo.Events e
      ON e.Id = t.EventId

    INNER JOIN dbo.Orders o
      ON o.Id = t.OrderId

    OUTER APPLY (
      SELECT TOP (1)
        ei.Url AS CoverUrl

      FROM dbo.EventImages ei

      WHERE
        ei.EventId = e.Id
        AND ei.Kind = 'cover'
        AND ei.IsActive = 1

      ORDER BY
        ei.SortOrder ASC,
        ei.CreatedAt DESC
    ) eventCover

    LEFT JOIN dbo.Localities l
      ON l.Id = t.LocalityId

    WHERE
      tt.SenderUserId = @auth0Subject

    ORDER BY
      tt.CreatedAt DESC;
  `);
}

/* =========================================================
 * LIST RECEIVED TRANSFERS
 * ======================================================= */

/**
 * Lists transfers addressed to the email of
 * the authenticated customer.
 *
 * The transfer may be pending even though
 * Tickets.CustomerId still belongs to sender.
 */
export async function LIST_RECEIVED_TRANSFERS(
  auth0Subject
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'auth0Subject',
    sql.NVarChar(200),
    auth0Subject
  );

  return request.query(`
    SELECT

      tt.Id AS id,

      tt.TicketId AS ticketId,

      tt.SenderUserId AS senderUserId,

      tt.SenderEmail AS senderEmail,

      tt.RecipientEmail AS recipientEmail,

      tt.RecipientName AS recipientName,

      CASE
        WHEN
          tt.Status = 'pending'
          AND tt.ExpiresAt IS NOT NULL
          AND tt.ExpiresAt <= SYSUTCDATETIME()
        THEN 'expired'

        ELSE tt.Status
      END AS status,

      tt.CreatedAt AS createdAt,

      tt.CompletedAt AS completedAt,

      tt.CancelledAt AS cancelledAt,

      tt.ExpiresAt AS expiresAt,

      tt.Notes AS notes,

      t.QRCode AS ticketCode,

      t.Status AS ticketStatus,

      e.Id AS eventId,

      e.Name AS eventName,

      e.Slug AS eventSlug,

      eventCover.CoverUrl
        AS coverImageUrl,

      t.TierNameSnapshot
        AS tierName,

      l.Name AS localityName,

      t.SectionNameSnapshot
        AS sectionName,

      t.SeatLabel AS seatLabel,

      o.Code AS orderCode

    FROM dbo.Customers customer

    INNER JOIN dbo.TicketTransfers tt
      ON LOWER(tt.RecipientEmail) =
         LOWER(customer.Email)

    INNER JOIN dbo.Tickets t
      ON t.Id = tt.TicketId

    INNER JOIN dbo.Events e
      ON e.Id = t.EventId

    INNER JOIN dbo.Orders o
      ON o.Id = t.OrderId

    OUTER APPLY (
      SELECT TOP (1)
        ei.Url AS CoverUrl

      FROM dbo.EventImages ei

      WHERE
        ei.EventId = e.Id
        AND ei.Kind = 'cover'
        AND ei.IsActive = 1

      ORDER BY
        ei.SortOrder ASC,
        ei.CreatedAt DESC
    ) eventCover

    LEFT JOIN dbo.Localities l
      ON l.Id = t.LocalityId

    WHERE
      customer.Auth0Subject = @auth0Subject
      AND customer.IsDeleted = 0

    ORDER BY
      tt.CreatedAt DESC;
  `);
}

/* =========================================================
 * GET TRANSFER
 * ======================================================= */

/**
 * Gets one transfer and the current ticket owner.
 */
export async function GET_TRANSFER_BY_ID(
  transferId,
  transaction = null
) {
  const pool =
    transaction ??
    await connectDB();

  const request =
    pool.request();

  request.input(
    'transferId',
    sql.UniqueIdentifier,
    transferId
  );

  const result =
    await request.query(`
      SELECT TOP (1)

        tt.Id AS id,

        tt.TicketId AS ticketId,

        tt.SenderUserId AS senderUserId,

        tt.SenderEmail AS senderEmail,

        tt.RecipientEmail AS recipientEmail,

        tt.RecipientName AS recipientName,

        tt.Status AS status,

        tt.CreatedAt AS createdAt,

        tt.CompletedAt AS completedAt,

        tt.CancelledAt AS cancelledAt,

        tt.ExpiresAt AS expiresAt,

        tt.Notes AS notes,

        t.CustomerId AS currentCustomerId,

        t.Status AS ticketStatus,

        currentOwner.Auth0Subject
          AS currentOwnerAuth0Subject,

        currentOwner.Email
          AS currentOwnerEmail

      FROM dbo.TicketTransfers tt

      INNER JOIN dbo.Tickets t
        ON t.Id = tt.TicketId

      LEFT JOIN dbo.Customers currentOwner
        ON currentOwner.Id = t.CustomerId
        AND currentOwner.IsDeleted = 0

      WHERE
        tt.Id = @transferId;
    `);

  return result.recordset[0] ?? null;
}

/* =========================================================
 * ACCEPT TRANSFER
 * ======================================================= */

/**
 * Atomically accepts a transfer.
 *
 * Security rules:
 *
 * 1. Recipient must be an existing active Customer
 *    linked to the authenticated Auth0 subject.
 *
 * 2. Authenticated Customer email must equal
 *    TicketTransfers.RecipientEmail.
 *
 * 3. Transfer must still be pending.
 *
 * 4. Transfer must not be expired.
 *
 * 5. Ticket must still be issued.
 *
 * 6. Ticket MUST still belong to the original
 *    sender stored in SenderUserId.
 *
 * 7. Tickets.CustomerId is changed only after
 *    all validations pass.
 */
export async function ACCEPT_TICKET_TRANSFER({
  transferId,
  recipientAuth0Subject,
}) {
  const pool =
    await connectDB();

  const transaction =
    new sql.Transaction(pool);

  await transaction.begin(
    sql.ISOLATION_LEVEL.SERIALIZABLE
  );

  try {
    /* -----------------------------------------------------
     * Resolve recipient from trusted Auth0 identity
     * --------------------------------------------------- */

    const recipientRequest =
      new sql.Request(transaction);

    recipientRequest.input(
      'recipientAuth0Subject',
      sql.NVarChar(200),
      recipientAuth0Subject
    );

    const recipientResult =
      await recipientRequest.query(`
        SELECT TOP (1)
          c.Id AS id,
          c.Email AS email,
          c.FullName AS fullName,
          c.Auth0Subject AS auth0Subject

        FROM dbo.Customers c WITH (
          UPDLOCK,
          HOLDLOCK
        )

        WHERE
          c.Auth0Subject =
            @recipientAuth0Subject

          AND c.IsDeleted = 0;
      `);

    const recipient =
      recipientResult.recordset[0];

    if (!recipient) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'RECIPIENT_CUSTOMER_NOT_FOUND',
      };
    }

    if (!recipient.email) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'RECIPIENT_EMAIL_NOT_FOUND',
      };
    }

    /* -----------------------------------------------------
     * Lock transfer + ticket + current owner
     * --------------------------------------------------- */

    const transferRequest =
      new sql.Request(transaction);

    transferRequest.input(
      'transferId',
      sql.UniqueIdentifier,
      transferId
    );

    const transferResult =
      await transferRequest.query(`
        SELECT TOP (1)

          tt.Id AS id,

          tt.TicketId AS ticketId,

          tt.SenderUserId AS senderUserId,

          tt.SenderEmail AS senderEmail,

          tt.RecipientEmail AS recipientEmail,

          tt.Status AS status,

          tt.ExpiresAt AS expiresAt,

          t.CustomerId AS currentCustomerId,

          t.Status AS ticketStatus,

          currentOwner.Auth0Subject
            AS currentOwnerAuth0Subject,

          currentOwner.Email
            AS currentOwnerEmail

        FROM dbo.TicketTransfers tt WITH (
          UPDLOCK,
          HOLDLOCK
        )

        INNER JOIN dbo.Tickets t WITH (
          UPDLOCK,
          HOLDLOCK
        )
          ON t.Id = tt.TicketId

        LEFT JOIN dbo.Customers currentOwner
          ON currentOwner.Id = t.CustomerId
          AND currentOwner.IsDeleted = 0

        WHERE
          tt.Id = @transferId
          AND t.IsDeleted = 0;
      `);

    const transfer =
      transferResult.recordset[0];

    if (!transfer) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'TRANSFER_NOT_FOUND',
      };
    }

    /* -----------------------------------------------------
     * Transfer state
     * --------------------------------------------------- */

    if (
      transfer.status !== 'pending'
    ) {
      await transaction.rollback();

      return {
        ok: false,
        code:
          transfer.status === 'expired'
            ? 'TRANSFER_EXPIRED'
            : 'TRANSFER_NOT_PENDING',
      };
    }

    /*
     * Use SQL Server's UTC clock for the actual
     * state transition rather than relying only
     * on Node's local clock.
     */
    const expireRequest =
      new sql.Request(transaction);

    expireRequest.input(
      'transferId',
      sql.UniqueIdentifier,
      transferId
    );

    const expiredResult =
      await expireRequest.query(`
        UPDATE dbo.TicketTransfers

        SET
          Status = 'expired',
          CompletedAt = NULL,
          CancelledAt = NULL

        OUTPUT
          inserted.Id AS id

        WHERE
          Id = @transferId
          AND Status = 'pending'
          AND ExpiresAt IS NOT NULL
          AND ExpiresAt <= SYSUTCDATETIME();
      `);

    if (
      expiredResult.recordset.length > 0
    ) {
      await transaction.commit();

      return {
        ok: false,
        code: 'TRANSFER_EXPIRED',
      };
    }

    /* -----------------------------------------------------
     * Recipient identity
     * --------------------------------------------------- */

    if (
      String(
        transfer.recipientEmail ?? ''
      )
        .trim()
        .toLowerCase() !==
      String(
        recipient.email ?? ''
      )
        .trim()
        .toLowerCase()
    ) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'TRANSFER_RECIPIENT_MISMATCH',
      };
    }

    /* -----------------------------------------------------
     * Ticket status
     * --------------------------------------------------- */

    if (
      transfer.ticketStatus !== 'issued'
    ) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'TICKET_NOT_TRANSFERABLE',
      };
    }

    /* -----------------------------------------------------
     * Critical ownership validation
     *
     * The ticket must STILL belong to the same
     * Auth0 user that initiated the transfer.
     * --------------------------------------------------- */

    if (
      !transfer.currentOwnerAuth0Subject ||
      String(
        transfer.currentOwnerAuth0Subject
      ) !==
      String(
        transfer.senderUserId
      )
    ) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'TICKET_OWNER_CHANGED',
      };
    }

    if (
      String(
        transfer.currentCustomerId
      ).toLowerCase() ===
      String(
        recipient.id
      ).toLowerCase()
    ) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'TICKET_ALREADY_OWNED_BY_RECIPIENT',
      };
    }

    /* -----------------------------------------------------
     * Transfer ownership
     * --------------------------------------------------- */

    const updateTicketRequest =
      new sql.Request(transaction);

    updateTicketRequest.input(
      'ticketId',
      sql.UniqueIdentifier,
      transfer.ticketId
    );

    updateTicketRequest.input(
      'currentCustomerId',
      sql.UniqueIdentifier,
      transfer.currentCustomerId
    );

    updateTicketRequest.input(
      'recipientCustomerId',
      sql.UniqueIdentifier,
      recipient.id
    );

    const updatedTicketResult =
      await updateTicketRequest.query(`
        UPDATE dbo.Tickets

        SET
          CustomerId = @recipientCustomerId,
          UpdatedAt = SYSUTCDATETIME()

        OUTPUT
          inserted.Id AS id,
          inserted.CustomerId AS customerId,
          inserted.Status AS status,
          inserted.UpdatedAt AS updatedAt

        WHERE
          Id = @ticketId
          AND CustomerId = @currentCustomerId
          AND Status = 'issued'
          AND IsDeleted = 0;
      `);

    if (
      updatedTicketResult.recordset.length !== 1
    ) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'TICKET_OWNERSHIP_UPDATE_FAILED',
      };
    }

    /* -----------------------------------------------------
     * Complete transfer
     * --------------------------------------------------- */

    const completeRequest =
      new sql.Request(transaction);

    completeRequest.input(
      'transferId',
      sql.UniqueIdentifier,
      transferId
    );

    const completedResult =
      await completeRequest.query(`
        UPDATE dbo.TicketTransfers

        SET
          Status = 'completed',
          CompletedAt = SYSUTCDATETIME(),
          CancelledAt = NULL

        OUTPUT
          inserted.Id AS id,
          inserted.TicketId AS ticketId,
          inserted.SenderUserId AS senderUserId,
          inserted.SenderEmail AS senderEmail,
          inserted.RecipientEmail AS recipientEmail,
          inserted.RecipientName AS recipientName,
          inserted.Status AS status,
          inserted.CreatedAt AS createdAt,
          inserted.CompletedAt AS completedAt,
          inserted.ExpiresAt AS expiresAt

        WHERE
          Id = @transferId
          AND Status = 'pending';
      `);

    if (
      completedResult.recordset.length !== 1
    ) {
      await transaction.rollback();

      return {
        ok: false,
        code: 'TRANSFER_COMPLETION_FAILED',
      };
    }

    await transaction.commit();

    return {
      ok: true,

      transfer:
        completedResult.recordset[0],

      ticket:
        updatedTicketResult.recordset[0],
    };
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {
      // Ignore rollback error.
    }

    throw error;
  }
}

/* =========================================================
 * CANCEL TRANSFER
 * ======================================================= */

/**
 * Cancels a pending transfer.
 *
 * Only the original authenticated sender may
 * cancel the transfer.
 *
 * An already expired transfer is first moved
 * to "expired" rather than "cancelled".
 */
export async function CANCEL_TICKET_TRANSFER({
  transferId,
  senderAuth0Subject,
}) {
  const pool =
    await connectDB();

  const transaction =
    new sql.Transaction(pool);

  await transaction.begin(
    sql.ISOLATION_LEVEL.SERIALIZABLE
  );

  try {
    const expireRequest =
      new sql.Request(transaction);

    expireRequest.input(
      'transferId',
      sql.UniqueIdentifier,
      transferId
    );

    expireRequest.input(
      'senderAuth0Subject',
      sql.NVarChar(200),
      senderAuth0Subject
    );

    const expiredResult =
      await expireRequest.query(`
        UPDATE dbo.TicketTransfers

        SET
          Status = 'expired',
          CompletedAt = NULL,
          CancelledAt = NULL

        OUTPUT
          inserted.Id AS id,
          inserted.TicketId AS ticketId,
          inserted.Status AS status,
          inserted.ExpiresAt AS expiresAt

        WHERE
          Id = @transferId
          AND SenderUserId = @senderAuth0Subject
          AND Status = 'pending'
          AND ExpiresAt IS NOT NULL
          AND ExpiresAt <= SYSUTCDATETIME();
      `);

    if (
      expiredResult.recordset.length > 0
    ) {
      await transaction.commit();

      return {
        ok: false,
        code: 'TRANSFER_EXPIRED',
        transfer:
          expiredResult.recordset[0],
      };
    }

    const cancelRequest =
      new sql.Request(transaction);

    cancelRequest.input(
      'transferId',
      sql.UniqueIdentifier,
      transferId
    );

    cancelRequest.input(
      'senderAuth0Subject',
      sql.NVarChar(200),
      senderAuth0Subject
    );

    const result =
      await cancelRequest.query(`
        UPDATE dbo.TicketTransfers

        SET
          Status = 'cancelled',
          CancelledAt = SYSUTCDATETIME(),
          CompletedAt = NULL

        OUTPUT
          inserted.Id AS id,
          inserted.TicketId AS ticketId,
          inserted.Status AS status,
          inserted.CancelledAt AS cancelledAt

        WHERE
          Id = @transferId
          AND SenderUserId = @senderAuth0Subject
          AND Status = 'pending';
      `);

    await transaction.commit();

    if (
      result.recordset.length === 0
    ) {
      return {
        ok: false,
        code: 'TRANSFER_NOT_CANCELLABLE',
      };
    }

    return {
      ok: true,
      transfer:
        result.recordset[0],
    };
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {
      // Ignore rollback error.
    }

    throw error;
  }
}