import {
  Resend,
} from 'resend';

function createHttpError(
  message,
  status = 500,
  code = 'EMAIL_SERVICE_ERROR',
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

function resendApiKey() {
  const value =
    process.env
      .RESEND_API_KEY
      ?.trim();

  if (!value) {
    throw createHttpError(
      'RESEND_API_KEY is not configured',
      500,
      'RESEND_API_KEY_MISSING'
    );
  }

  return value;
}

function fromAddress() {
  const value =
    process.env
      .RESEND_FROM_EMAIL
      ?.trim();

  if (!value) {
    throw createHttpError(
      'RESEND_FROM_EMAIL is not configured',
      500,
      'RESEND_FROM_EMAIL_MISSING'
    );
  }

  return value;
}

function normalizeEmail(
  email
) {
  if (
    typeof email !==
    'string'
  ) {
    return null;
  }

  const value =
    email
      .trim()
      .toLowerCase();

  return value ||
    null;
}

function escapeHtml(
  value
) {
  return String(
    value ?? ''
  )
    .replace(
      /&/g,
      '&amp;'
    )
    .replace(
      /</g,
      '&lt;'
    )
    .replace(
      />/g,
      '&gt;'
    )
    .replace(
      /"/g,
      '&quot;'
    )
    .replace(
      /'/g,
      '&#039;'
    );
}

function getResendClient() {
  return new Resend(
    resendApiKey()
  );
}

/**
 * Envía el correo para que un comprador
 * establezca la contraseña de su nueva
 * cuenta Primetix.
 *
 * IMPORTANTE:
 *
 * passwordTicket es sensible.
 * Nunca debe imprimirse en logs.
 */
export async function sendAccountActivationEmail({
  email,
  fullName = null,
  passwordTicket,
}) {
  const normalizedEmail =
    normalizeEmail(
      email
    );

  if (!normalizedEmail) {
    throw createHttpError(
      'Customer email is required',
      400,
      'EMAIL_REQUIRED'
    );
  }

  if (
    typeof passwordTicket !==
      'string' ||
    !passwordTicket.trim()
  ) {
    throw createHttpError(
      'Password activation ticket is required',
      400,
      'PASSWORD_TICKET_REQUIRED'
    );
  }

  const safeName =
    fullName?.trim()
      ? escapeHtml(
          fullName.trim()
        )
      : 'Cliente';

  const subject =
    'Tu cuenta Primetix está lista';

  const text = `
Hola ${fullName?.trim() || 'Cliente'},

Tu compra fue procesada correctamente y hemos preparado tu cuenta Primetix.

Para establecer tu contraseña y acceder a tus boletos, utiliza el siguiente enlace:

${passwordTicket}

Este enlace tiene una duración limitada.

Si no realizaste esta compra, puedes ignorar este mensaje.

Primetix
`.trim();

  const html = `
<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1.0"
    />
    <title>
      Tu cuenta Primetix está lista
    </title>
  </head>

  <body
    style="
      margin:0;
      padding:0;
      background:#f4f6f8;
      font-family:Arial,Helvetica,sans-serif;
      color:#1f2937;
    "
  >
    <table
      width="100%"
      cellpadding="0"
      cellspacing="0"
      role="presentation"
      style="
        background:#f4f6f8;
        padding:32px 16px;
      "
    >
      <tr>
        <td align="center">

          <table
            width="100%"
            cellpadding="0"
            cellspacing="0"
            role="presentation"
            style="
              max-width:600px;
              background:#ffffff;
              border-radius:16px;
              overflow:hidden;
              border:1px solid #e5e7eb;
            "
          >
            <tr>
              <td
                style="
                  padding:32px;
                "
              >
                <h1
                  style="
                    margin:0 0 18px;
                    font-size:26px;
                    line-height:1.2;
                    color:#111827;
                  "
                >
                  Tu cuenta Primetix está lista
                </h1>

                <p
                  style="
                    margin:0 0 16px;
                    font-size:16px;
                    line-height:1.6;
                  "
                >
                  Hola ${safeName},
                </p>

                <p
                  style="
                    margin:0 0 16px;
                    font-size:16px;
                    line-height:1.6;
                  "
                >
                  Tu compra fue procesada correctamente.
                  Hemos preparado automáticamente tu
                  cuenta Primetix para que puedas acceder
                  a tus boletos.
                </p>

                <p
                  style="
                    margin:0 0 24px;
                    font-size:16px;
                    line-height:1.6;
                  "
                >
                  Solo necesitas establecer tu contraseña.
                </p>

                <table
                  cellpadding="0"
                  cellspacing="0"
                  role="presentation"
                >
                  <tr>
                    <td
                      style="
                        border-radius:10px;
                        background:#111827;
                      "
                    >
                      <a
                        href="${escapeHtml(
                          passwordTicket
                        )}"
                        target="_blank"
                        rel="noopener noreferrer"
                        style="
                          display:inline-block;
                          padding:14px 22px;
                          font-size:16px;
                          font-weight:700;
                          color:#ffffff;
                          text-decoration:none;
                        "
                      >
                        Establecer mi contraseña
                      </a>
                    </td>
                  </tr>
                </table>

                <p
                  style="
                    margin:28px 0 0;
                    font-size:14px;
                    line-height:1.6;
                    color:#6b7280;
                  "
                >
                  Este enlace tiene una duración limitada.
                  Si no realizaste esta compra, puedes
                  ignorar este mensaje.
                </p>

              </td>
            </tr>
          </table>

        </td>
      </tr>
    </table>
  </body>
</html>
`.trim();

  const resend =
    getResendClient();

  let response;

  try {
    response =
      await resend.emails.send(
        {
          from:
            fromAddress(),

          to: [
            normalizedEmail,
          ],

          subject,

          text,

          html,
        }
      );
  } catch (error) {
    throw createHttpError(
      'Unable to send account activation email',
      502,
      'RESEND_SEND_ERROR',
      {
        message:
          error?.message ??
          'Unknown Resend error',
      }
    );
  }

  /**
   * Resend puede devolver:
   *
   * {
   *   data: { id: ... },
   *   error: null
   * }
   *
   * o un error dentro de response.error.
   */
  if (
    response?.error
  ) {
    throw createHttpError(
      response.error
        .message ??
        'Resend rejected the email',
      502,
      'RESEND_EMAIL_REJECTED',
      {
        name:
          response.error
            .name ??
          null,

        statusCode:
          response.error
            .statusCode ??
          null,
      }
    );
  }

  const messageId =
    response
      ?.data
      ?.id ??
    response
      ?.id ??
    null;

  if (!messageId) {
    throw createHttpError(
      'Resend did not return a message id',
      502,
      'RESEND_MESSAGE_ID_MISSING'
    );
  }

  return {
    sent:
      true,

    messageId,

    email:
      normalizedEmail,
  };
}