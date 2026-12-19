import {
  GET_LOOKUP,
} from '../../database/queries/lookupQueries.js';

/**
 * Returns an application error
 * for an invalid lookup type.
 */
function createInvalidLookupError() {
  const error = new Error(
    'Invalid lookup type'
  );

  error.status = 400;
  error.code = 'INVALID_LOOKUP';

  return error;
}

/**
 * Normalizes SQL Server values
 * for the public lookup response.
 */
function normalizeLookupData(
  type,
  rows
) {
  return rows.map((row) => {
    if (type === 'currencies') {
      return {
        code: row.code,
        symbol: row.symbol,
        name: row.name,

        decimalPlaces:
          Number(
            row.decimalPlaces
          ),
      };
    }

    if (
      type === 'event-statuses' ||
      type === 'order-statuses'
    ) {
      return {
        code: row.code,
        name: row.name,
        description:
          row.description,

        isTerminal:
          Boolean(
            row.isTerminal
          ),
      };
    }

    if (
      type === 'decoration-kinds'
    ) {
      return {
        code: row.code,
        name: row.name,

        defaultWidth:
          Number(
            row.defaultWidth
          ),

        defaultHeight:
          Number(
            row.defaultHeight
          ),

        defaultColor:
          row.defaultColor,

        borderStyle:
          row.borderStyle,

        defaultLabel:
          row.defaultLabel,

        iconSvg:
          row.iconSvg,
      };
    }

    return row;
  });
}

/**
 * Returns the requested public lookup.
 */
export async function getLookup(type) {
  const result =
    await GET_LOOKUP(type);

  if (!result) {
    throw createInvalidLookupError();
  }

  return {
    data:
      normalizeLookupData(
        type,
        result.recordset
      ),
  };
}