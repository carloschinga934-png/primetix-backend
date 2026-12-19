import crypto from 'crypto';

const AUTH0_DOMAIN =
  process.env.AUTH0_DOMAIN;

const AUTH0_M2M_CLIENT_ID =
  process.env.AUTH0_M2M_CLIENT_ID;

const AUTH0_M2M_CLIENT_SECRET =
  process.env.AUTH0_M2M_CLIENT_SECRET;

const AUTH0_DATABASE_CONNECTION =
  process.env.AUTH0_DATABASE_CONNECTION ||
  'Username-Password-Authentication';

let cachedManagementToken = null;
let cachedManagementTokenExpiresAt = 0;

function createHttpError(
  message,
  status = 500,
  code = 'AUTH0_ERROR',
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

function ensureAuth0Config() {
  const missing = [];

  if (!AUTH0_DOMAIN) {
    missing.push(
      'AUTH0_DOMAIN'
    );
  }

  if (!AUTH0_M2M_CLIENT_ID) {
    missing.push(
      'AUTH0_M2M_CLIENT_ID'
    );
  }

  if (!AUTH0_M2M_CLIENT_SECRET) {
    missing.push(
      'AUTH0_M2M_CLIENT_SECRET'
    );
  }

  if (!AUTH0_DATABASE_CONNECTION) {
    missing.push(
      'AUTH0_DATABASE_CONNECTION'
    );
  }

  if (missing.length) {
    throw createHttpError(
      `Missing Auth0 configuration: ${missing.join(', ')}`,
      500,
      'AUTH0_CONFIG_MISSING'
    );
  }
}

function normalizeDomain(
  domain
) {
  return String(domain || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
}

function normalizeEmail(
  email
) {
  if (
    typeof email !== 'string'
  ) {
    return null;
  }

  const normalized =
    email
      .trim()
      .toLowerCase();

  return normalized ||
    null;
}

async function parseAuth0Response(
  response
) {
  const text =
    await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(
      text
    );
  } catch {
    return {
      raw: text,
    };
  }
}

async function getManagementToken() {
  ensureAuth0Config();

  const now =
    Date.now();

  if (
    cachedManagementToken &&
    cachedManagementTokenExpiresAt >
      now + 60_000
  ) {
    return cachedManagementToken;
  }

  const domain =
    normalizeDomain(
      AUTH0_DOMAIN
    );

  const response =
    await fetch(
      `https://${domain}/oauth/token`,
      {
        method:
          'POST',

        headers: {
          'Content-Type':
            'application/json',
        },

        body:
          JSON.stringify(
            {
              client_id:
                AUTH0_M2M_CLIENT_ID,

              client_secret:
                AUTH0_M2M_CLIENT_SECRET,

              audience:
                `https://${domain}/api/v2/`,

              grant_type:
                'client_credentials',
            }
          ),
      }
    );

  const data =
    await parseAuth0Response(
      response
    );

  if (
    !response.ok ||
    !data?.access_token
  ) {
    throw createHttpError(
      'Unable to obtain Auth0 Management API token',
      502,
      'AUTH0_MANAGEMENT_TOKEN_ERROR',
      data
    );
  }

  cachedManagementToken =
    data.access_token;

  const expiresInSeconds =
    Number(
      data.expires_in ||
        3600
    );

  cachedManagementTokenExpiresAt =
    Date.now() +
    expiresInSeconds * 1000;

  return cachedManagementToken;
}

async function auth0ManagementRequest(
  path,
  {
    method = 'GET',
    body = null,
  } = {}
) {
  ensureAuth0Config();

  const token =
    await getManagementToken();

  const domain =
    normalizeDomain(
      AUTH0_DOMAIN
    );

  const response =
    await fetch(
      `https://${domain}/api/v2${path}`,
      {
        method,

        headers: {
          Authorization:
            `Bearer ${token}`,

          'Content-Type':
            'application/json',
        },

        body:
          body
            ? JSON.stringify(
                body
              )
            : undefined,
      }
    );

  const data =
    await parseAuth0Response(
      response
    );

  if (!response.ok) {
    throw createHttpError(
      data?.message ||
        data?.error ||
        'Auth0 Management API request failed',
      response.status,
      'AUTH0_MANAGEMENT_API_ERROR',
      data
    );
  }

  return data;
}

export async function findAuth0UsersByEmail(
  email
) {
  const normalizedEmail =
    normalizeEmail(
      email
    );

  if (!normalizedEmail) {
    throw createHttpError(
      'Email is required',
      400,
      'AUTH0_EMAIL_REQUIRED'
    );
  }

  const encodedEmail =
    encodeURIComponent(
      normalizedEmail
    );

  const result =
    await auth0ManagementRequest(
      `/users-by-email?email=${encodedEmail}`
    );

  return Array.isArray(
    result
  )
    ? result
    : [];
}

export async function createAuth0DatabaseUser({
  email,
  fullName = null,
}) {
  const normalizedEmail =
    normalizeEmail(
      email
    );

  if (!normalizedEmail) {
    throw createHttpError(
      'Email is required',
      400,
      'AUTH0_EMAIL_REQUIRED'
    );
  }

  const temporaryPassword =
    `${crypto
      .randomBytes(24)
      .toString('base64url')}Aa1!`;

  const payload = {
    connection:
      AUTH0_DATABASE_CONNECTION,

    email:
      normalizedEmail,

    password:
      temporaryPassword,

    email_verified:
      false,

    verify_email:
      false,
  };

  if (
    typeof fullName ===
      'string' &&
    fullName.trim()
  ) {
    payload.name =
      fullName.trim();
  }

  const user =
    await auth0ManagementRequest(
      '/users',
      {
        method:
          'POST',

        body:
          payload,
      }
    );

  if (!user?.user_id) {
    throw createHttpError(
      'Auth0 did not return a user_id',
      502,
      'AUTH0_USER_ID_MISSING'
    );
  }

  return user;
}

export async function resolveOrCreateAuth0User({
  email,
  fullName = null,
}) {
  const normalizedEmail =
    normalizeEmail(
      email
    );

  if (!normalizedEmail) {
    throw createHttpError(
      'Email is required',
      400,
      'AUTH0_EMAIL_REQUIRED'
    );
  }

  const existingUsers =
    await findAuth0UsersByEmail(
      normalizedEmail
    );

  const databaseUsers =
    existingUsers.filter(
      (user) =>
        Array.isArray(
          user.identities
        ) &&
        user.identities.some(
          (identity) =>
            identity.connection ===
            AUTH0_DATABASE_CONNECTION
        )
    );

  if (
    databaseUsers.length >
    1
  ) {
    throw createHttpError(
      'Multiple Auth0 database users use this email',
      409,
      'AUTH0_EMAIL_AMBIGUOUS'
    );
  }

  if (
    databaseUsers.length ===
    1
  ) {
    return {
      user:
        databaseUsers[0],

      created:
        false,
    };
  }

  const createdUser =
    await createAuth0DatabaseUser(
      {
        email:
          normalizedEmail,

        fullName,
      }
    );

  return {
    user:
      createdUser,

    created:
      true,
  };
}

export async function createPasswordChangeTicket({
  userId,
  ttlSeconds = 86400,
}) {
  if (
    typeof userId !==
      'string' ||
    !userId.trim()
  ) {
    throw createHttpError(
      'Auth0 user id is required',
      400,
      'AUTH0_USER_ID_REQUIRED'
    );
  }

  const result =
    await auth0ManagementRequest(
      '/tickets/password-change',
      {
        method:
          'POST',

        body: {
          user_id:
            userId.trim(),

          ttl_sec:
            ttlSeconds,

          mark_email_as_verified:
            false,

          includeEmailInRedirect:
            false,
        },
      }
    );

  if (!result?.ticket) {
    throw createHttpError(
      'Auth0 did not return a password change ticket',
      502,
      'AUTH0_PASSWORD_TICKET_MISSING'
    );
  }

  return result;
}