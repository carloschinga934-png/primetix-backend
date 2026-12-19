import {
  GET_CUSTOMER_BY_ID,
  GET_CUSTOMER_BY_AUTH0_SUBJECT,
  GET_CUSTOMERS_BY_EMAIL,
  INSERT_CUSTOMER,
  LINK_CUSTOMER_AUTH0_SUBJECT,
  MARK_CUSTOMER_AUTH0_PROVISIONED,
  MARK_CUSTOMER_ACCOUNT_ACTIVATION_SENT,
} from '../../database/queries/customerQueries.js';

import {
  resolveOrCreateAuth0User,
  createPasswordChangeTicket,
} from '../Auth0/Auth0.service.js';

import {
  sendAccountActivationEmail,
} from '../Email/Email.service.js';

/**
 * Error HTTP interno del servicio.
 */
function createHttpError(
  message,
  status = 500,
  code = 'CUSTOMER_ACCOUNT_ERROR'
) {
  const error =
    new Error(message);

  error.status =
    status;

  error.code =
    code;

  return error;
}

/**
 * Obtiene un Customer activo por Id.
 */
async function getCustomer(
  customerId
) {
  if (!customerId) {
    throw createHttpError(
      'Customer id is required',
      400,
      'CUSTOMER_ID_REQUIRED'
    );
  }

  const result =
    await GET_CUSTOMER_BY_ID(
      customerId
    );

  if (
    !result
      ?.recordset
      ?.length
  ) {
    throw createHttpError(
      'Customer not found',
      404,
      'CUSTOMER_NOT_FOUND'
    );
  }

  return result
    .recordset[0];
}

/**
 * Genera un nuevo password-change ticket.
 *
 * El ticket:
 *
 * - no se guarda en SQL;
 * - no se imprime en logs;
 * - tiene una duración limitada;
 * - se entrega únicamente por correo.
 */
async function generateActivationTicket({
  auth0Subject,
}) {
  const ticketResult =
    await createPasswordChangeTicket(
      {
        userId:
          auth0Subject,

        // 24 horas
        ttlSeconds:
          86400,
      }
    );

  if (!ticketResult?.ticket) {
    throw createHttpError(
      'Auth0 did not return an activation ticket',
      502,
      'AUTH0_ACTIVATION_TICKET_MISSING'
    );
  }

  return ticketResult.ticket;
}

/**
 * Genera el enlace de activación,
 * envía el correo y, únicamente después
 * de que Resend acepte el mensaje,
 * marca AccountActivationSentAt.
 */
async function deliverAccountActivation({
  customer,
  auth0Subject,
}) {
  if (!customer?.email) {
    throw createHttpError(
      'Customer does not have an email address',
      409,
      'CUSTOMER_EMAIL_REQUIRED'
    );
  }

  /**
   * STEP 1
   *
   * Generar ticket Auth0.
   */
  const passwordTicket =
    await generateActivationTicket(
      {
        auth0Subject,
      }
    );

  /**
   * STEP 2
   *
   * Enviar correo.
   *
   * passwordTicket nunca debe
   * imprimirse en logs.
   */
  const emailResult =
    await sendAccountActivationEmail(
      {
        email:
          customer.email,

        fullName:
          customer.fullName,

        passwordTicket,
      }
    );

  if (
    !emailResult?.sent ||
    !emailResult?.messageId
  ) {
    throw createHttpError(
      'Account activation email was not accepted',
      502,
      'ACCOUNT_ACTIVATION_EMAIL_NOT_SENT'
    );
  }

  /**
   * STEP 3
   *
   * El proveedor aceptó el correo.
   *
   * Ahora sí marcamos la activación
   * como enviada.
   */
  const markedResult =
    await MARK_CUSTOMER_ACCOUNT_ACTIVATION_SENT(
      {
        customerId:
          customer.customerId,

        auth0Subject,
      }
    );

  let updatedCustomer =
    customer;

  if (
    markedResult
      ?.recordset
      ?.length
  ) {
    updatedCustomer =
      markedResult
        .recordset[0];
  } else {
    updatedCustomer =
      await getCustomer(
        customer.customerId
      );
  }

  return {
    customer:
      updatedCustomer,

    emailSent:
      true,

    /**
     * Podemos conservar el ID de Resend
     * para observabilidad.
     *
     * No contiene el password ticket.
     */
    emailMessageId:
      emailResult.messageId,
  };
}

/**
 * Aprovisiona la cuenta Auth0 de un comprador
 * después de un pago exitoso.
 *
 * IMPORTANTE:
 *
 * Esta función debe ejecutarse después del
 * COMMIT de la transacción SQL que confirma
 * el pago y crea los tickets.
 *
 *
 * FLUJO PARA CUENTA NUEVA
 *
 * Customer
 *    ↓
 * crear usuario Auth0
 *    ↓
 * vincular Auth0Subject
 *    ↓
 * Auth0ProvisionedAt
 *    ↓
 * crear password ticket
 *    ↓
 * enviar email con Resend
 *    ↓
 * AccountActivationSentAt
 *
 *
 * FLUJO DE REINTENTO
 *
 * Auth0Subject != NULL
 * Auth0ProvisionedAt != NULL
 * AccountActivationSentAt == NULL
 *    ↓
 * nuevo password ticket
 *    ↓
 * nuevo intento de correo
 */
export async function provisionCustomerAccount({
  customerId,
}) {
  let customer =
    await getCustomer(
      customerId
    );

  if (!customer.email) {
    throw createHttpError(
      'Customer does not have an email address',
      409,
      'CUSTOMER_EMAIL_REQUIRED'
    );
  }

  /**
   * =========================================================
   * CASO 1
   *
   * Cuenta aprovisionada y correo de activación
   * ya enviado.
   *
   * No hacemos absolutamente nada.
   * =========================================================
   */
  if (
    customer.auth0Subject &&
    customer.auth0ProvisionedAt &&
    customer.accountActivationSentAt
  ) {
    return {
      provisioned:
        false,

      alreadyLinked:
        true,

      activationPending:
        false,

      activationAlreadySent:
        true,

      existingAccount:
        false,

      customerId:
        customer.customerId,

      auth0Subject:
        customer.auth0Subject,

      auth0UserCreated:
        false,

      emailSent:
        false,

      emailMessageId:
        null,

      passwordTicket:
        null,
    };
  }

  /**
   * =========================================================
   * CASO 2
   *
   * Cuenta aprovisionada pero correo pendiente.
   *
   * Esto permite recuperar:
   *
   * - fallo de Auth0 ticket;
   * - fallo de Resend;
   * - caída del backend;
   * - reintento del webhook.
   * =========================================================
   */
  if (
    customer.auth0Subject &&
    customer.auth0ProvisionedAt &&
    !customer.accountActivationSentAt
  ) {
    const delivery =
      await deliverAccountActivation(
        {
          customer,

          auth0Subject:
            customer.auth0Subject,
        }
      );

    customer =
      delivery.customer;

    return {
      provisioned:
        false,

      alreadyLinked:
        true,

      activationPending:
        false,

      activationAlreadySent:
        false,

      existingAccount:
        false,

      customerId:
        customer.customerId,

      auth0Subject:
        customer.auth0Subject,

      auth0UserCreated:
        false,

      emailSent:
        true,

      emailMessageId:
        delivery.emailMessageId,

      /**
       * Nunca devolvemos el password ticket.
       */
      passwordTicket:
        null,
    };
  }

  /**
   * =========================================================
   * CASO 3
   *
   * Customer ya vinculado a Auth0 pero NO
   * fue aprovisionado automáticamente por
   * Primetix.
   *
   * Lo tratamos como una cuenta existente.
   *
   * No mandamos reset de contraseña.
   * =========================================================
   */
  if (
    customer.auth0Subject &&
    !customer.auth0ProvisionedAt
  ) {
    return {
      provisioned:
        false,

      alreadyLinked:
        true,

      activationPending:
        false,

      activationAlreadySent:
        false,

      existingAccount:
        true,

      customerId:
        customer.customerId,

      auth0Subject:
        customer.auth0Subject,

      auth0UserCreated:
        false,

      emailSent:
        false,

      emailMessageId:
        null,

      passwordTicket:
        null,
    };
  }

  /**
   * =========================================================
   * CASO 4
   *
   * Customer todavía no tiene Auth0Subject.
   *
   * Buscar o crear usuario Auth0.
   * =========================================================
   */
  const {
    user,
    created,
  } =
    await resolveOrCreateAuth0User(
      {
        email:
          customer.email,

        fullName:
          customer.fullName,
      }
    );

  if (!user?.user_id) {
    throw createHttpError(
      'Auth0 user does not contain user_id',
      502,
      'AUTH0_USER_ID_MISSING'
    );
  }

  /**
   * =========================================================
   * Vincular Customer ↔ Auth0
   * =========================================================
   */
  const linkedResult =
    await LINK_CUSTOMER_AUTH0_SUBJECT(
      {
        customerId:
          customer.customerId,

        auth0Subject:
          user.user_id,
      }
    );

  if (
    linkedResult
      ?.recordset
      ?.length
  ) {
    customer =
      linkedResult
        .recordset[0];
  } else {
    customer =
      await getCustomer(
        customerId
      );
  }

  /**
   * =========================================================
   * Auth0 ya tenía este usuario.
   *
   * No fue creado por este proceso.
   *
   * Solamente vinculamos el Customer.
   * =========================================================
   */
  if (!created) {
    return {
      provisioned:
        true,

      alreadyLinked:
        false,

      activationPending:
        false,

      activationAlreadySent:
        false,

      existingAccount:
        true,

      customerId:
        customer.customerId,

      auth0Subject:
        user.user_id,

      auth0UserCreated:
        false,

      emailSent:
        false,

      emailMessageId:
        null,

      passwordTicket:
        null,
    };
  }

  /**
   * =========================================================
   * Usuario NUEVO creado en Auth0.
   *
   * Marcamos que fue aprovisionado
   * automáticamente por Primetix.
   * =========================================================
   */
  const provisionedResult =
    await MARK_CUSTOMER_AUTH0_PROVISIONED(
      {
        customerId:
          customer.customerId,

        auth0Subject:
          user.user_id,
      }
    );

  if (
    provisionedResult
      ?.recordset
      ?.length
  ) {
    customer =
      provisionedResult
        .recordset[0];
  } else {
    customer =
      await getCustomer(
        customerId
      );
  }

  /**
   * =========================================================
   * Enviar activación.
   *
   * Si Auth0 o Resend fallan:
   *
   * Auth0ProvisionedAt permanece guardado.
   * AccountActivationSentAt permanece NULL.
   *
   * Por lo tanto el siguiente intento entrará
   * en CASO 2.
   * =========================================================
   */
  const delivery =
    await deliverAccountActivation(
      {
        customer,

        auth0Subject:
          user.user_id,
      }
    );

  customer =
    delivery.customer;

  return {
    provisioned:
      true,

    alreadyLinked:
      false,

    activationPending:
      false,

    activationAlreadySent:
      false,

    existingAccount:
      false,

    customerId:
      customer.customerId,

    auth0Subject:
      user.user_id,

    auth0UserCreated:
      true,

    emailSent:
      true,

    emailMessageId:
      delivery.emailMessageId,

    /**
     * Nunca exponemos el password ticket.
     */
    passwordTicket:
      null,
  };
}
/**
 * Resuelve o crea el Customer correspondiente
 * a un usuario que YA está autenticado con Auth0.
 *
 * auth0Subject y email deben venir únicamente
 * desde una capa de servidor confiable.
 */
export async function ensureAuthenticatedCustomer({
  auth0Subject,
  email,
}) {
  const normalizedAuth0Subject =
    String(auth0Subject ?? '').trim();

  const normalizedEmail =
    String(email ?? '')
      .trim()
      .toLowerCase();

  if (!normalizedAuth0Subject) {
    throw createHttpError(
      'Auth0 subject is required',
      401,
      'AUTH_REQUIRED'
    );
  }

  if (!normalizedEmail) {
    throw createHttpError(
      'Authenticated user email is required',
      409,
      'AUTHENTICATED_EMAIL_REQUIRED'
    );
  }

  /*
   * 1. Primero Auth0Subject.
   *
   * Si ya existe, esa es nuestra identidad
   * principal y no necesitamos hacer nada.
   */
  const byAuth0 =
    await GET_CUSTOMER_BY_AUTH0_SUBJECT(
      normalizedAuth0Subject
    );

  if (
    byAuth0
      ?.recordset
      ?.length
  ) {
    return byAuth0.recordset[0];
  }

  /*
   * 2. Buscar Customer local por correo.
   */
  const byEmail =
    await GET_CUSTOMERS_BY_EMAIL(
      normalizedEmail
    );

  const matches =
    byEmail?.recordset ?? [];

  /*
   * No elegimos arbitrariamente cuando
   * existen duplicados de email.
   */
  if (matches.length > 1) {
    throw createHttpError(
      'Multiple customers exist for the authenticated email',
      409,
      'CUSTOMER_EMAIL_DUPLICATED'
    );
  }

  /*
   * 3. Ya existe Customer por email.
   *
   * Vincularlo al Auth0Subject actual si
   * todavía no tiene identidad.
   */
  if (matches.length === 1) {
    const customer =
      matches[0];

    if (
      customer.auth0Subject &&
      customer.auth0Subject !==
        normalizedAuth0Subject
    ) {
      throw createHttpError(
        'Customer email is already linked to another identity',
        409,
        'CUSTOMER_IDENTITY_CONFLICT'
      );
    }

    if (
      customer.auth0Subject ===
      normalizedAuth0Subject
    ) {
      return customer;
    }

    const linked =
      await LINK_CUSTOMER_AUTH0_SUBJECT({
        customerId:
          customer.customerId,

        auth0Subject:
          normalizedAuth0Subject,
      });

    if (
      linked
        ?.recordset
        ?.length
    ) {
      return linked.recordset[0];
    }

    const reloaded =
      await GET_CUSTOMER_BY_AUTH0_SUBJECT(
        normalizedAuth0Subject
      );

    if (
      reloaded
        ?.recordset
        ?.length
    ) {
      return reloaded.recordset[0];
    }

    throw createHttpError(
      'Customer identity could not be linked',
      409,
      'CUSTOMER_LINK_FAILED'
    );
  }

  /*
   * 4. El usuario existe en Auth0 pero jamás
   * tuvo Customer en Primetix.
   *
   * Crear el Customer directamente vinculado
   * con su Auth0Subject.
   */
  try {
    const inserted =
      await INSERT_CUSTOMER({
        email:
          normalizedEmail,

        fullName:
          null,

        phone:
          null,

        countryCode:
          null,

        locale:
          null,

        auth0Subject:
          normalizedAuth0Subject,

        acceptsMarketing:
          false,
      });

    if (
      inserted
        ?.recordset
        ?.length
    ) {
      return inserted.recordset[0];
    }
  } catch (error) {
    /*
     * Puede ocurrir que dos solicitudes
     * simultáneas hayan intentado crear
     * el mismo Auth0Subject.
     *
     * Reintentamos resolución antes de fallar.
     */
    const existing =
      await GET_CUSTOMER_BY_AUTH0_SUBJECT(
        normalizedAuth0Subject
      );

    if (
      existing
        ?.recordset
        ?.length
    ) {
      return existing.recordset[0];
    }

    throw error;
  }

  throw createHttpError(
    'Authenticated customer could not be created',
    500,
    'CUSTOMER_CREATE_FAILED'
  );
}