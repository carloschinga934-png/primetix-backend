import {
  GET_CUSTOMER_BY_AUTH0_SUBJECT,
  GET_CUSTOMERS_BY_EMAIL,
  INSERT_CUSTOMER,
  UPDATE_CUSTOMER_CHECKOUT_PROFILE,
} from '../../database/queries/customerQueries.js';

/**
 * Normaliza strings opcionales.
 */
function normalizeOptionalString(
  value
) {
  if (
    typeof value !== 'string'
  ) {
    return null;
  }

  const normalized =
    value.trim();

  return normalized ||
    null;
}

/**
 * Normaliza email.
 */
function normalizeEmail(
  value
) {
  const normalized =
    normalizeOptionalString(
      value
    );

  return normalized
    ? normalized.toLowerCase()
    : null;
}

/**
 * Crea un error HTTP.
 */
function createHttpError(
  message,
  status,
  code,
  details = null
) {
  const error =
    new Error(message);

  error.status =
    status;

  error.code =
    code;

  if (details) {
    error.details =
      details;
  }

  return error;
}

/**
 * Resuelve el Customer que será asociado
 * con una orden.
 *
 * Casos:
 *
 * 1. Usuario autenticado:
 *    Auth0Subject es la identidad principal.
 *
 * 2. Invitado:
 *    Se intenta resolver mediante email.
 *
 * IMPORTANTE:
 *
 * Auth0Subject solamente debe ser enviado
 * por una capa de servidor confiable.
 * Nunca debe tomarse directamente de React.
 */
export async function resolveCheckoutCustomer({
  email,
  fullName = null,
  phone,
  countryCode = null,
  locale = null,
  auth0Subject = null,
  acceptsMarketing = false,
}) {
  const normalizedEmail =
    normalizeEmail(
      email
    );

  const normalizedPhone =
    normalizeOptionalString(
      phone
    );

  const normalizedFullName =
    normalizeOptionalString(
      fullName
    );

  const normalizedCountryCode =
    normalizeOptionalString(
      countryCode
    );

  const normalizedLocale =
    normalizeOptionalString(
      locale
    );

  const normalizedAuth0Subject =
    normalizeOptionalString(
      auth0Subject
    );

  if (!normalizedEmail) {
    throw createHttpError(
      'Customer email is required',
      400,
      'CUSTOMER_EMAIL_REQUIRED'
    );
  }

  if (!normalizedPhone) {
    throw createHttpError(
      'Customer phone is required',
      400,
      'CUSTOMER_PHONE_REQUIRED'
    );
  }

  // =========================================================
  // 1. Usuario autenticado con Auth0
  // =========================================================

  if (
    normalizedAuth0Subject
  ) {
    const byAuth0 =
      await GET_CUSTOMER_BY_AUTH0_SUBJECT(
        normalizedAuth0Subject
      );

    if (
      byAuth0
        .recordset
        .length
    ) {
      const existing =
        byAuth0
          .recordset[0];

      const updated =
        await UPDATE_CUSTOMER_CHECKOUT_PROFILE(
          {
            customerId:
              existing.customerId,

            email:
              normalizedEmail,

            fullName:
              normalizedFullName,

            phone:
              normalizedPhone,

            countryCode:
              normalizedCountryCode,

            locale:
              normalizedLocale,

            auth0Subject:
              normalizedAuth0Subject,
          }
        );

      return updated
        .recordset[0];
    }

    /**
     * Auth0Subject todavía no existe.
     *
     * Intentamos vincular una cuenta local existente
     * usando email.
     */
    const emailResult =
      await GET_CUSTOMERS_BY_EMAIL(
        normalizedEmail
      );

    const emailMatches =
      emailResult
        .recordset;

    /**
     * Si solo existe un Customer con ese correo,
     * podemos vincularlo con la identidad Auth0.
     */
    if (
      emailMatches.length === 1
    ) {
      const existing =
        emailMatches[0];

      /**
       * No debemos reemplazar una identidad Auth0
       * diferente que ya esté vinculada.
       */
      if (
        existing.auth0Subject &&
        existing.auth0Subject !==
          normalizedAuth0Subject
      ) {
        throw createHttpError(
          'Customer email is already linked to another identity',
          409,
          'CUSTOMER_IDENTITY_CONFLICT'
        );
      }

      const updated =
        await UPDATE_CUSTOMER_CHECKOUT_PROFILE(
          {
            customerId:
              existing.customerId,

            email:
              normalizedEmail,

            fullName:
              normalizedFullName,

            phone:
              normalizedPhone,

            countryCode:
              normalizedCountryCode,

            locale:
              normalizedLocale,

            auth0Subject:
              normalizedAuth0Subject,
          }
        );

      return updated
        .recordset[0];
    }

    /**
     * Email duplicado.
     *
     * Como IX_Customers_Email no es UNIQUE,
     * no seleccionamos arbitrariamente un registro.
     */
    if (
      emailMatches.length > 1
    ) {
      throw createHttpError(
        'Multiple customers use this email address',
        409,
        'CUSTOMER_EMAIL_AMBIGUOUS'
      );
    }

    /**
     * No existe Customer local:
     * creamos uno vinculado a Auth0.
     */
    const inserted =
      await INSERT_CUSTOMER(
        {
          email:
            normalizedEmail,

          fullName:
            normalizedFullName,

          phone:
            normalizedPhone,

          countryCode:
            normalizedCountryCode,

          locale:
            normalizedLocale,

          auth0Subject:
            normalizedAuth0Subject,

          acceptsMarketing:
            Boolean(
              acceptsMarketing
            ),
        }
      );

    return inserted
      .recordset[0];
  }

  // =========================================================
  // 2. Checkout invitado
  // =========================================================

  const emailResult =
    await GET_CUSTOMERS_BY_EMAIL(
      normalizedEmail
    );

  const emailMatches =
    emailResult
      .recordset;

  /**
   * Un único Customer:
   * reutilizamos el registro.
   */
  if (
    emailMatches.length === 1
  ) {
    const existing =
      emailMatches[0];

    const updated =
      await UPDATE_CUSTOMER_CHECKOUT_PROFILE(
        {
          customerId:
            existing.customerId,

          email:
            normalizedEmail,

          fullName:
            normalizedFullName,

          phone:
            normalizedPhone,

          countryCode:
            normalizedCountryCode,

          locale:
            normalizedLocale,
        }
      );

    return updated
      .recordset[0];
  }

  /**
   * Si existen varios Customers con el mismo email,
   * no podemos decidir cuál corresponde al invitado.
   *
   * Creamos uno nuevo sin Auth0Subject.
   */
  const inserted =
    await INSERT_CUSTOMER(
      {
        email:
          normalizedEmail,

        fullName:
          normalizedFullName,

        phone:
          normalizedPhone,

        countryCode:
          normalizedCountryCode,

        locale:
          normalizedLocale,

        auth0Subject:
          null,

        acceptsMarketing:
          Boolean(
            acceptsMarketing
          ),
      }
    );

  return inserted
    .recordset[0];
}