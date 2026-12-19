import {
  GET_ADMIN_TICKET_SCAN_BY_ID,
  LIST_ADMIN_TICKET_SCAN_EVENTS,
  LIST_ADMIN_TICKET_SCANS,
  VALIDATE_AND_REGISTER_TICKET_SCAN,
} from '../../database/queries/ticketScanQueries.js';

import {
  AppError,
} from '../../utils/AppError.js';

/* =========================================================
 * HELPERS
 * ======================================================= */

function toNumber(
  value
) {
  return Number(
    value ?? 0
  );
}

function normalizeText(
  value
) {
  if (
    typeof value !==
    'string'
  ) {
    return '';
  }

  return value.trim();
}

function normalizeResult(
  value
) {
  const result =
    normalizeText(
      value
    ).toLowerCase();

  if (!result) {
    return null;
  }

  const allowedResults =
    [
      'valid',
      'already_used',
      'revoked',
      'invalid',
      'error',
    ];

  if (
    !allowedResults.includes(
      result
    )
  ) {
    throw new AppError(
      'Invalid ticket scan result filter.',
      400,
      'INVALID_SCAN_RESULT'
    );
  }

  return result;
}

function mapScan(
  row = {}
) {
  return {
    id:
      row.id,

    ticketId:
      row.ticketId,

    eventId:
      row.eventId,

    eventName:
      row.eventName,

    eventSlug:
      row.eventSlug,

    scanner: {
      id:
        row.scannerUserId,

      name:
        row.scannerName,

      email:
        row.scannerEmail,

      role: {
        code:
          row.scannerRoleCode,

        name:
          row.scannerRoleName,
      },
    },

    ticketCode:
      row.ticketCode,

    result:
      row.result,

    error: {
      code:
        row.errorCode,

      message:
        row.errorMessage,
    },

    gateName:
      row.gateName,

    scannedAt:
      row.scannedAt,

    createdAt:
      row.createdAt,

    ticket: row.ticketId
      ? {
          status:
            row.ticketStatus,

          tierName:
            row.tierName,

          localityId:
            row.localityId,

          localityName:
            row.localityName,

          sectionId:
            row.sectionId,

          sectionName:
            row.sectionName,

          seatLabel:
            row.seatLabel,

          rowLabel:
            row.rowLabel,

          colLabel:
            row.colLabel,

          orderId:
            row.orderId,

          orderCode:
            row.orderCode,
        }
      : null,
  };
}

/* =========================================================
 * VALIDATE SCAN
 * ======================================================= */

/**
 * Validates one ticket QR code and registers
 * the scan attempt.
 *
 * scannerUserId must come from the authenticated
 * user, never from the request body.
 */
export async function validateTicketScan({
  qrCode,
  scannerUserId,
  scannerRole,
  gateName = null,
}) {
  const normalizedQrCode =
    normalizeText(
      qrCode
    );

  const normalizedGateName =
    normalizeText(
      gateName
    );

  const normalizedRole =
    normalizeText(
      scannerRole
    ).toLowerCase();

  if (!normalizedQrCode) {
    throw new AppError(
      'QR code is required.',
      400,
      'QR_CODE_REQUIRED'
    );
  }

  if (
    normalizedQrCode.length >
    200
  ) {
    throw new AppError(
      'QR code exceeds the maximum allowed length.',
      400,
      'QR_CODE_TOO_LONG'
    );
  }

  if (!scannerUserId) {
    throw new AppError(
      'Authenticated scanner user is required.',
      401,
      'SCANNER_USER_REQUIRED'
    );
  }

  /*
   * Fernando defined the intended production flow
   * using a user with role "scanner".
   *
   * We also allow admin/super_admin here so the
   * endpoint can be tested from the BackOffice.
   * Later the React Native scanner app can use
   * only the scanner role if desired.
   */
  const allowedRoles =
    [
      'scanner',
      'admin',
      'super_admin',
    ];

  if (
    !allowedRoles.includes(
      normalizedRole
    )
  ) {
    throw new AppError(
      'User is not authorized to scan tickets.',
      403,
      'SCANNER_ROLE_REQUIRED'
    );
  }

  if (
    normalizedGateName.length >
    100
  ) {
    throw new AppError(
      'Gate name exceeds the maximum allowed length.',
      400,
      'GATE_NAME_TOO_LONG'
    );
  }

  const result =
    await VALIDATE_AND_REGISTER_TICKET_SCAN({
      qrCode:
        normalizedQrCode,

      scannerUserId,

      gateName:
        normalizedGateName ||
        null,
    });

  return {
    scanId:
      result.scanId,

    scannedAt:
      result.scannedAt,

    result:
      result.result,

    valid:
      Boolean(
        result.valid
      ),

    error:
      result.errorCode
        ? {
            code:
              result.errorCode,

            message:
              result.errorMessage,
          }
        : null,

    ticket:
      result.ticket
        ? {
            id:
              result.ticket.id,

            orderId:
              result.ticket.orderId,

            orderItemId:
              result.ticket.orderItemId,

            eventId:
              result.ticket.eventId,

            eventName:
              result.ticket.eventName,

            eventSlug:
              result.ticket.eventSlug,

            tierId:
              result.ticket.tierId,

            tierName:
              result.ticket.tierName,

            localityId:
              result.ticket.localityId,

            localityName:
              result.ticket.localityName,

            sectionId:
              result.ticket.sectionId,

            sectionName:
              result.ticket.sectionName,

            seatLabel:
              result.ticket.seatLabel,

            rowLabel:
              result.ticket.rowLabel,

            colLabel:
              result.ticket.colLabel,

            qrCode:
              result.ticket.qrCode,

            status:
              result.ticket.status,

            priceCents:
              toNumber(
                result.ticket
                  .priceCents
              ),

            currency: {
              id:
                result.ticket
                  .currencyId,

              code:
                result.ticket
                  .currencyCode,

              symbol:
                result.ticket
                  .currencySymbol,
            },

            issuedAt:
              result.ticket
                .issuedAt,

            usedAt:
              result.ticket
                .usedAt,

            revokedAt:
              result.ticket
                .revokedAt,
          }
        : null,
  };
}

/* =========================================================
 * EVENTS
 * ======================================================= */

/**
 * Returns events and scan metrics for the
 * administrative scan history screen.
 */
export async function listAdminTicketScanEvents() {
  const result =
    await LIST_ADMIN_TICKET_SCAN_EVENTS();

  const rows =
    result.recordset ??
    [];

  return rows.map(
    (
      row
    ) => ({
      id:
        row.id,

      name:
        row.name,

      slug:
        row.slug,

      startsAt:
        row.startsAt,

      endsAt:
        row.endsAt,

      metrics: {
        total:
          toNumber(
            row.totalScans
          ),

        valid:
          toNumber(
            row.validScans
          ),

        alreadyUsed:
          toNumber(
            row.alreadyUsedScans
          ),

        revoked:
          toNumber(
            row.revokedScans
          ),

        errors:
          toNumber(
            row.errorScans
          ),
      },
    })
  );
}

/* =========================================================
 * LIST SCANS
 * ======================================================= */

/**
 * Returns scan history with optional filters.
 */
export async function listAdminTicketScans(
  filters = {}
) {
  const eventId =
    normalizeText(
      filters.eventId
    );

  const search =
    normalizeText(
      filters.search
    );

  const resultFilter =
    normalizeResult(
      filters.result
    );

  const result =
    await LIST_ADMIN_TICKET_SCANS({
      eventId:
        eventId ||
        null,

      result:
        resultFilter,

      search:
        search ||
        null,
    });

  const rows =
    result.recordset ??
    [];

  return rows.map(
    mapScan
  );
}

/* =========================================================
 * DETAIL
 * ======================================================= */

/**
 * Returns one scan record by id.
 */
export async function getAdminTicketScanById(
  scanId
) {
  const normalizedId =
    normalizeText(
      scanId
    );

  if (!normalizedId) {
    throw new AppError(
      'Scan id is required.',
      400,
      'SCAN_ID_REQUIRED'
    );
  }

  const row =
    await GET_ADMIN_TICKET_SCAN_BY_ID(
      normalizedId
    );

  if (!row) {
    throw new AppError(
      'Ticket scan not found.',
      404,
      'TICKET_SCAN_NOT_FOUND'
    );
  }

  return {
    ...mapScan(
      row
    ),

    ticket: row.ticketId
      ? {
          ...mapScan(
            row
          ).ticket,

          tierId:
            row.tierId,

          priceCents:
            toNumber(
              row.priceCents
            ),

          currency: {
            id:
              row.currencyId,

            code:
              row.currencyCode,

            symbol:
              row.currencySymbol,
          },

          issuedAt:
            row.issuedAt,

          usedAt:
            row.usedAt,

          revokedAt:
            row.revokedAt,
        }
      : null,
  };
}