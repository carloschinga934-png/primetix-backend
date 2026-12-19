import { randomUUID } from 'crypto';
import sql from 'mssql';

import {
  connectDB,
} from '../../config/db.js';

/**
 * Busca un Customer por su identificador
 * único de Auth0.
 */
export async function GET_CUSTOMER_BY_AUTH0_SUBJECT(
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
    SELECT TOP (1)
      c.Id AS customerId,
      c.Email AS email,
      c.FullName AS fullName,
      c.Phone AS phone,
      c.CountryCode AS countryCode,
      c.Locale AS locale,
      c.Auth0Subject AS auth0Subject,
      c.Auth0ProvisionedAt AS auth0ProvisionedAt,
      c.AccountActivationSentAt AS accountActivationSentAt,
      c.AcceptsMarketing AS acceptsMarketing,
      c.CreatedAt AS createdAt,
      c.UpdatedAt AS updatedAt

    FROM dbo.Customers c

    WHERE
      c.Auth0Subject = @auth0Subject
      AND c.IsDeleted = 0;
  `);
}

/**
 * Busca Customers activos por email.
 *
 * IMPORTANTE:
 * IX_Customers_Email actualmente NO es UNIQUE.
 *
 * Por ello devolvemos todos los registros
 * coincidentes y la capa de servicio decidirá
 * cómo proceder si existen duplicados.
 */
export async function GET_CUSTOMERS_BY_EMAIL(
  email
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'email',
    sql.NVarChar(200),
    email
  );

  return request.query(`
    SELECT
      c.Id AS customerId,
      c.Email AS email,
      c.FullName AS fullName,
      c.Phone AS phone,
      c.CountryCode AS countryCode,
      c.Locale AS locale,
      c.Auth0Subject AS auth0Subject,
      c.Auth0ProvisionedAt AS auth0ProvisionedAt,
      c.AccountActivationSentAt AS accountActivationSentAt,
      c.AcceptsMarketing AS acceptsMarketing,
      c.CreatedAt AS createdAt,
      c.UpdatedAt AS updatedAt

    FROM dbo.Customers c

    WHERE
      LOWER(LTRIM(RTRIM(c.Email))) =
        LOWER(LTRIM(RTRIM(@email)))

      AND c.IsDeleted = 0

    ORDER BY
      c.CreatedAt ASC;
  `);
}

/**
 * Busca un Customer por Id.
 */
export async function GET_CUSTOMER_BY_ID(
  customerId
) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'customerId',
    sql.UniqueIdentifier,
    customerId
  );

  return request.query(`
    SELECT TOP (1)
      c.Id AS customerId,
      c.Email AS email,
      c.FullName AS fullName,
      c.Phone AS phone,
      c.CountryCode AS countryCode,
      c.Locale AS locale,
      c.Auth0Subject AS auth0Subject,
      c.Auth0ProvisionedAt AS auth0ProvisionedAt,
      c.AccountActivationSentAt AS accountActivationSentAt,
      c.AcceptsMarketing AS acceptsMarketing,
      c.CreatedAt AS createdAt,
      c.UpdatedAt AS updatedAt

    FROM dbo.Customers c

    WHERE
      c.Id = @customerId
      AND c.IsDeleted = 0;
  `);
}

/**
 * Crea un Customer local de Primetix.
 *
 * Puede representar:
 *
 * - usuario autenticado con Auth0
 * - comprador invitado
 */
export async function INSERT_CUSTOMER({
  customerId =
    randomUUID(),

  email,

  fullName = null,

  phone,

  countryCode = null,

  locale = null,

  auth0Subject = null,

  acceptsMarketing = false,
}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'customerId',
    sql.UniqueIdentifier,
    customerId
  );

  request.input(
    'email',
    sql.NVarChar(200),
    email
  );

  request.input(
    'fullName',
    sql.NVarChar(200),
    fullName ?? null
  );

  request.input(
    'phone',
    sql.NVarChar(50),
    phone
  );

  request.input(
    'countryCode',
    sql.NVarChar(3),
    countryCode ?? null
  );

  request.input(
    'locale',
    sql.NVarChar(10),
    locale ?? null
  );

  request.input(
    'auth0Subject',
    sql.NVarChar(200),
    auth0Subject ?? null
  );

  request.input(
    'acceptsMarketing',
    sql.Bit,
    acceptsMarketing
      ? 1
      : 0
  );

  await request.query(`
    INSERT INTO dbo.Customers (
      Id,
      Email,
      FullName,
      Phone,
      CountryCode,
      Locale,
      Auth0Subject,
      Auth0ProvisionedAt,
      AccountActivationSentAt,
      AcceptsMarketing,
      CreatedAt,
      UpdatedAt,
      IsDeleted,
      DeletedAt
    )

    VALUES (
      @customerId,
      @email,
      @fullName,
      @phone,
      @countryCode,
      @locale,
      @auth0Subject,
      NULL,
      NULL,
      @acceptsMarketing,
      SYSUTCDATETIME(),
      SYSUTCDATETIME(),
      0,
      NULL
    );
  `);

  return GET_CUSTOMER_BY_ID(
    customerId
  );
}

/**
 * Sincroniza información básica del comprador.
 *
 * No elimina información existente si el nuevo
 * valor llega vacío/null.
 */
export async function UPDATE_CUSTOMER_CHECKOUT_PROFILE({
  customerId,

  email = null,

  fullName = null,

  phone = null,

  countryCode = null,

  locale = null,

  auth0Subject = null,
}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'customerId',
    sql.UniqueIdentifier,
    customerId
  );

  request.input(
    'email',
    sql.NVarChar(200),
    email ?? null
  );

  request.input(
    'fullName',
    sql.NVarChar(200),
    fullName ?? null
  );

  request.input(
    'phone',
    sql.NVarChar(50),
    phone ?? null
  );

  request.input(
    'countryCode',
    sql.NVarChar(3),
    countryCode ?? null
  );

  request.input(
    'locale',
    sql.NVarChar(10),
    locale ?? null
  );

  request.input(
    'auth0Subject',
    sql.NVarChar(200),
    auth0Subject ?? null
  );

  await request.query(`
    UPDATE dbo.Customers

    SET
      Email =
        COALESCE(
          @email,
          Email
        ),

      FullName =
        COALESCE(
          @fullName,
          FullName
        ),

      Phone =
        COALESCE(
          @phone,
          Phone
        ),

      CountryCode =
        COALESCE(
          @countryCode,
          CountryCode
        ),

      Locale =
        COALESCE(
          @locale,
          Locale
        ),

      Auth0Subject =
        COALESCE(
          @auth0Subject,
          Auth0Subject
        ),

      UpdatedAt =
        SYSUTCDATETIME()

    WHERE
      Id = @customerId
      AND IsDeleted = 0;
  `);

  return GET_CUSTOMER_BY_ID(
    customerId
  );
}

/**
 * Vincula un Customer local con una
 * identidad Auth0.
 *
 * Reglas:
 *
 * - Si Auth0Subject es NULL, lo vincula.
 * - Si ya tiene el mismo Auth0Subject,
 *   la operación es idempotente.
 * - Si ya tiene otra identidad Auth0,
 *   no la reemplaza.
 * - Un Auth0Subject no puede pertenecer
 *   a otro Customer activo.
 */
export async function LINK_CUSTOMER_AUTH0_SUBJECT({
  customerId,
  auth0Subject,
}) {
  const pool =
    await connectDB();

  const transaction =
    new sql.Transaction(
      pool
    );

  let transactionStarted =
    false;

  try {
    await transaction.begin(
      sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    transactionStarted =
      true;

    const customerRequest =
      new sql.Request(
        transaction
      );

    customerRequest.input(
      'customerId',
      sql.UniqueIdentifier,
      customerId
    );

    const customerResult =
      await customerRequest.query(`
        SELECT TOP (1)
          c.Id AS customerId,
          c.Auth0Subject AS auth0Subject

        FROM dbo.Customers c
        WITH (
          UPDLOCK,
          HOLDLOCK
        )

        WHERE
          c.Id = @customerId
          AND c.IsDeleted = 0;
      `);

    if (
      !customerResult
        .recordset
        .length
    ) {
      const error =
        new Error(
          'Customer not found'
        );

      error.status =
        404;

      error.code =
        'CUSTOMER_NOT_FOUND';

      throw error;
    }

    const customer =
      customerResult
        .recordset[0];

    /**
     * Ya está vinculado con la misma
     * identidad.
     */
    if (
      customer.auth0Subject ===
      auth0Subject
    ) {
      await transaction.commit();

      transactionStarted =
        false;

      return GET_CUSTOMER_BY_ID(
        customerId
      );
    }

    /**
     * Ya tiene otra identidad vinculada.
     */
    if (
      customer.auth0Subject &&
      customer.auth0Subject !==
        auth0Subject
    ) {
      const error =
        new Error(
          'Customer is already linked to another Auth0 identity'
        );

      error.status =
        409;

      error.code =
        'CUSTOMER_AUTH0_CONFLICT';

      throw error;
    }

    /**
     * Verifica que esta identidad Auth0
     * no pertenezca a otro Customer.
     */
    const auth0Request =
      new sql.Request(
        transaction
      );

    auth0Request.input(
      'customerId',
      sql.UniqueIdentifier,
      customerId
    );

    auth0Request.input(
      'auth0Subject',
      sql.NVarChar(200),
      auth0Subject
    );

    const conflictResult =
      await auth0Request.query(`
        SELECT TOP (1)
          c.Id AS customerId

        FROM dbo.Customers c
        WITH (
          UPDLOCK,
          HOLDLOCK
        )

        WHERE
          c.Auth0Subject =
            @auth0Subject

          AND c.Id <>
            @customerId

          AND c.IsDeleted = 0;
      `);

    if (
      conflictResult
        .recordset
        .length
    ) {
      const error =
        new Error(
          'Auth0 identity is already linked to another Customer'
        );

      error.status =
        409;

      error.code =
        'AUTH0_SUBJECT_ALREADY_LINKED';

      throw error;
    }

    const updateRequest =
      new sql.Request(
        transaction
      );

    updateRequest.input(
      'customerId',
      sql.UniqueIdentifier,
      customerId
    );

    updateRequest.input(
      'auth0Subject',
      sql.NVarChar(200),
      auth0Subject
    );

    await updateRequest.query(`
      UPDATE dbo.Customers

      SET
        Auth0Subject =
          @auth0Subject,

        UpdatedAt =
          SYSUTCDATETIME()

      WHERE
        Id =
          @customerId

        AND IsDeleted = 0

        AND Auth0Subject IS NULL;
    `);

    await transaction.commit();

    transactionStarted =
      false;

    return GET_CUSTOMER_BY_ID(
      customerId
    );
  } catch (error) {
    if (
      transactionStarted
    ) {
      try {
        await transaction.rollback();
      } catch {
        /**
         * SQL Server o mssql pueden haber
         * cerrado la transacción previamente.
         */
      }
    }

    throw error;
  }
}

/**
 * Marca que Primetix aprovisionó
 * automáticamente una cuenta Auth0.
 *
 * Es idempotente:
 *
 * si ya existe Auth0ProvisionedAt,
 * conserva la fecha original.
 */
export async function MARK_CUSTOMER_AUTH0_PROVISIONED({
  customerId,
  auth0Subject,
}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'customerId',
    sql.UniqueIdentifier,
    customerId
  );

  request.input(
    'auth0Subject',
    sql.NVarChar(200),
    auth0Subject
  );

  const result =
    await request.query(`
      UPDATE dbo.Customers

      SET
        Auth0ProvisionedAt =
          COALESCE(
            Auth0ProvisionedAt,
            SYSUTCDATETIME()
          ),

        UpdatedAt =
          SYSUTCDATETIME()

      WHERE
        Id = @customerId

        AND IsDeleted = 0

        AND Auth0Subject =
          @auth0Subject;
    `);

  if (
    result.rowsAffected?.[0] !==
    1
  ) {
    const error =
      new Error(
        'Customer could not be marked as Auth0 provisioned'
      );

    error.status =
      409;

    error.code =
      'CUSTOMER_AUTH0_PROVISION_MARK_FAILED';

    throw error;
  }

  return GET_CUSTOMER_BY_ID(
    customerId
  );
}

/**
 * Marca que el proceso de activación
 * de la cuenta fue enviado correctamente.
 *
 * IMPORTANTE:
 *
 * Esta función se debe llamar DESPUÉS de
 * que el sistema de correo confirme que
 * aceptó el mensaje.
 *
 * No debe llamarse solamente por haber
 * generado el password-change ticket.
 */
export async function MARK_CUSTOMER_ACCOUNT_ACTIVATION_SENT({
  customerId,
  auth0Subject,
}) {
  const pool =
    await connectDB();

  const request =
    pool.request();

  request.input(
    'customerId',
    sql.UniqueIdentifier,
    customerId
  );

  request.input(
    'auth0Subject',
    sql.NVarChar(200),
    auth0Subject
  );

  const result =
    await request.query(`
      UPDATE dbo.Customers

      SET
        AccountActivationSentAt =
          COALESCE(
            AccountActivationSentAt,
            SYSUTCDATETIME()
          ),

        UpdatedAt =
          SYSUTCDATETIME()

      WHERE
        Id = @customerId

        AND IsDeleted = 0

        AND Auth0Subject =
          @auth0Subject

        AND Auth0ProvisionedAt
          IS NOT NULL;
    `);

  if (
    result.rowsAffected?.[0] !==
    1
  ) {
    const error =
      new Error(
        'Customer activation could not be marked as sent'
      );

    error.status =
      409;

    error.code =
      'CUSTOMER_ACTIVATION_MARK_FAILED';

    throw error;
  }

  return GET_CUSTOMER_BY_ID(
    customerId
  );
}