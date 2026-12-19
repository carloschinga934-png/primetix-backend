import {
  createHmac,
  timingSafeEqual,
} from 'crypto';

import * as checkoutService
  from '../Checkout/Checkout.service.js';

import {
  provisionCustomerAccount,
} from '../Customer/CustomerAccount.service.js';

const DEFAULT_API_BASE_URL =
  'https://app.recurrente.com';

const WEBHOOK_TOLERANCE_SECONDS =
  300;

/**
 * Returns the configured Recurrente
 * API base URL.
 */
function apiBaseUrl() {
  const raw =
    process.env
      .RECURRENTE_API_BASE_URL
      ?.trim();

  return raw
    ? raw.replace(
        /\/+$/,
        ''
      )
    : DEFAULT_API_BASE_URL;
}

/**
 * Returns the Recurrente secret key.
 */
function secretKey() {
  const key =
    process.env
      .RECURRENTE_SECRET_KEY
      ?.trim();

  if (!key) {
    throw new Error(
      'RECURRENTE_SECRET_KEY is not configured'
    );
  }

  return key;
}

/**
 * Returns the Recurrente webhook secret.
 */
function webhookSecret() {
  const secret =
    process.env
      .RECURRENTE_WEBHOOK_SECRET
      ?.trim();

  if (!secret) {
    throw new Error(
      'RECURRENTE_WEBHOOK_SECRET is not configured'
    );
  }

  return secret;
}

/**
 * Verifies Recurrente / Svix signature
 * against the untouched request body.
 */
export function verifyWebhookSignature(
  rawBody,
  headers
) {
  const id =
    headers['svix-id'];

  const timestamp =
    headers['svix-timestamp'];

  const signatureHeader =
    headers['svix-signature'];

  if (
    !id ||
    !timestamp ||
    !signatureHeader
  ) {
    return false;
  }

  const timestampSeconds =
    Number(
      timestamp
    );

  if (
    !Number.isFinite(
      timestampSeconds
    )
  ) {
    return false;
  }

  if (
    Math.abs(
      Date.now() / 1000 -
        timestampSeconds
    ) >
    WEBHOOK_TOLERANCE_SECONDS
  ) {
    return false;
  }

  const secret =
    webhookSecret();

  /**
   * Svix secrets normally have the format:
   *
   * whsec_<base64>
   */
  const encodedSecret =
    secret.includes('_')
      ? secret
          .split('_')
          .slice(1)
          .join('_')
      : '';

  if (!encodedSecret) {
    return false;
  }

  let secretBytes;

  try {
    secretBytes =
      Buffer.from(
        encodedSecret,
        'base64'
      );
  } catch {
    return false;
  }

  if (
    secretBytes.length ===
    0
  ) {
    return false;
  }

  const signedContent =
    `${id}.${timestamp}.${rawBody}`;

  const expected =
    createHmac(
      'sha256',
      secretBytes
    )
      .update(
        signedContent
      )
      .digest();

  return String(
    signatureHeader
  )
    .split(/\s+/)
    .some(
      (entry) => {
        if (
          !entry.startsWith(
            'v1,'
          )
        ) {
          return false;
        }

        let received;

        try {
          received =
            Buffer.from(
              entry
                .slice(3)
                .trim(),
              'base64'
            );
        } catch {
          return false;
        }

        if (
          received.length !==
          expected.length
        ) {
          return false;
        }

        return timingSafeEqual(
          received,
          expected
        );
      }
    );
}

/**
 * Retrieves checkout metadata
 * from Recurrente.
 *
 * orderId was stored inside checkout
 * metadata when Primetix created it.
 */
async function getCheckout(
  checkoutId
) {
  const response =
    await fetch(
      `${apiBaseUrl()}/api/checkouts/${encodeURIComponent(
        checkoutId
      )}`,
      {
        method:
          'GET',

        headers: {
          'X-SECRET-KEY':
            secretKey(),

          Accept:
            'application/json',
        },

        cache:
          'no-store',
      }
    );

  let body =
    null;

  try {
    body =
      await response.json();
  } catch {
    // Handled below.
  }

  if (!response.ok) {
    const error =
      new Error(
        body?.message ??
          `Recurrente returned ${response.status}`
      );

    error.status =
      response.status;

    throw error;
  }

  return body;
}

/**
 * Normalizes Recurrente checkout metadata.
 */
function checkoutMetadata(
  checkout
) {
  const raw =
    checkout?.metadata;

  if (!raw) {
    return {};
  }

  if (
    typeof raw ===
    'string'
  ) {
    try {
      const parsed =
        JSON.parse(
          raw
        );

      return (
        parsed &&
        typeof parsed ===
          'object'
      )
        ? parsed
        : {};
    } catch {
      return {};
    }
  }

  return typeof raw ===
    'object'
    ? raw
    : {};
}

/**
 * Resolves:
 *
 * checkoutId
 * orderId
 * checkout metadata
 */
async function resolveOrderMetadata(
  payload
) {
  const checkoutId =
    payload?.checkout?.id;

  if (!checkoutId) {
    return {
      checkoutId:
        null,

      orderId:
        null,

      metadata:
        {},
    };
  }

  const checkout =
    await getCheckout(
      checkoutId
    );

  const metadata =
    checkoutMetadata(
      checkout
    );

  return {
    checkoutId,

    orderId:
      metadata.orderId ??
      null,

    metadata,
  };
}

/**
 * Post-payment account provisioning.
 *
 * IMPORTANT:
 *
 * This runs only AFTER confirmOrder()
 * completes its SQL transaction.
 *
 * Therefore Auth0 is never called from
 * inside the order/ticket SQL transaction.
 */
async function provisionPaidOrderCustomer(
  confirmationResult
) {
  const customerId =
    confirmationResult
      ?.customerId;

  if (!customerId) {
    console.warn(
      '[recurrente/webhook] paid order without customerId',
      {
        orderId:
          confirmationResult
            ?.orderId ??
          null,
      }
    );

    return {
      processed:
        false,

      reason:
        'missing_customer_id',
    };
  }

  const accountResult =
    await provisionCustomerAccount(
      {
        customerId,
      }
    );

  /**
   * Never log passwordTicket.
   *
   * The ticket is sensitive because
   * whoever owns it can establish the
   * Auth0 account password.
   */
  console.info(
    '[recurrente/webhook] customer account processed',
    {
      customerId:
        accountResult
          .customerId,

      provisioned:
        accountResult
          .provisioned,

      alreadyLinked:
        accountResult
          .alreadyLinked,

      auth0UserCreated:
        accountResult
          .auth0UserCreated ??
        false,

      passwordTicketCreated:
        Boolean(
          accountResult
            .passwordTicket
        ),
    }
  );

  return {
    processed:
      true,

    provisioned:
      accountResult
        .provisioned,

    alreadyLinked:
      accountResult
        .alreadyLinked,

    auth0UserCreated:
      accountResult
        .auth0UserCreated ??
      false,

    passwordTicketCreated:
      Boolean(
        accountResult
          .passwordTicket
      ),
  };
}

/**
 * Processes one verified
 * Recurrente webhook.
 */
export async function processWebhook(
  payload
) {
  const eventType =
    payload?.event_type;

  console.info(
    '[recurrente/webhook] received',
    {
      eventType,

      type:
        payload?.type,

      intentId:
        payload?.id,

      status:
        payload?.status,

      rawStatus:
        payload?.raw_status,

      checkoutId:
        payload?.checkout?.id ??
        null,
    }
  );

  /**
   * Pending is informational.
   *
   * Inventory remains reserved by
   * the Primetix pending order.
   */
  if (
    eventType ===
    'intent.pending'
  ) {
    return {
      processed:
        true,

      action:
        'pending',
    };
  }

  /**
   * intent.paid is not the merchant
   * success event used by Primetix.
   */
  if (
    eventType ===
    'intent.paid'
  ) {
    return {
      processed:
        true,

      action:
        'ignored_intent_paid',
    };
  }

  /**
   * Ignore unsupported webhook types.
   */
  if (
    eventType !==
      'intent.succeeded' &&
    eventType !==
      'intent.failed' &&
    eventType !==
      'intent.canceled'
  ) {
    return {
      processed:
        false,

      action:
        'ignored',
    };
  }

  const {
    checkoutId,
    orderId,
    metadata,
  } =
    await resolveOrderMetadata(
      payload
    );

  if (!checkoutId) {
    console.warn(
      '[recurrente/webhook] event without checkout',
      {
        eventType,

        intentId:
          payload?.id,
      }
    );

    return {
      processed:
        false,

      action:
        'missing_checkout',
    };
  }

  if (!orderId) {
    console.warn(
      '[recurrente/webhook] checkout without orderId',
      {
        checkoutId,
        eventType,
      }
    );

    return {
      processed:
        false,

      action:
        'missing_order_id',
    };
  }

  // =========================================================
  // SUCCESS
  // =========================================================

  if (
    eventType ===
    'intent.succeeded'
  ) {
    /**
     * STEP 1
     *
     * Confirm payment in SQL and create
     * all tickets atomically.
     */
    const result =
      await checkoutService
        .confirmOrder(
          orderId,
          {
            paymentProvider:
              'recurrente',

            paymentIntentId:
              payload.id,

            checkoutId,

            paymentMethod:
              payload.type ??
              null,

            currency:
              payload.currency ??
              null,

            amountPaidCents:
              payload
                .amount_in_cents ??
              null,

            metadata: {
              eventSlug:
                metadata
                  .eventSlug ??
                '',

              eventName:
                metadata
                  .eventName ??
                '',
            },
          }
        );

    console.info(
      '[recurrente/webhook] order confirmed',
      {
        orderId:
          result.orderId,

        customerId:
          result.customerId ??
          null,

        code:
          result.code,

        tickets:
          result.tickets
            ?.length ??
          0,

        alreadyConfirmed:
          result
            .alreadyConfirmed,
      }
    );

    /**
     * STEP 2
     *
     * SQL has already committed at this point.
     *
     * Now provision/link the Auth0 account.
     *
     * This also works when the webhook is
     * retried because CONFIRM_ORDER_PAID now
     * returns customerId for an already-paid
     * order as well.
     */
    let accountProvisioning;

    try {
      accountProvisioning =
        await provisionPaidOrderCustomer(
          result
        );
    } catch (error) {
      /**
       * IMPORTANT:
       *
       * The payment and tickets are already
       * safely committed.
       *
       * We do not attempt to rollback them.
       *
       * We rethrow so Recurrente can retry
       * the webhook and the idempotent
       * provisioning logic can try again.
       */
      console.error(
        '[recurrente/webhook] account provisioning failed',
        {
          orderId:
            result.orderId,

          customerId:
            result.customerId ??
            null,

          code:
            error?.code ??
            null,

          status:
            error?.status ??
            null,

          message:
            error?.message ??
            'Unknown account provisioning error',
        }
      );

      throw error;
    }

    return {
      processed:
        true,

      action:
        'paid',

      orderId:
        result.orderId,

      customerId:
        result.customerId ??
        null,

      alreadyConfirmed:
        result
          .alreadyConfirmed,

      ticketsCreated:
        result.tickets
          ?.length ??
        0,

      accountProvisioning,
    };
  }

  // =========================================================
  // FAILED / CANCELED
  // =========================================================

  const result =
    await checkoutService
      .cancelOrder(
        orderId
      );

  console.info(
    '[recurrente/webhook] order cancelled',
    {
      orderId:
        result.orderId,

      eventType,

      alreadyCancelled:
        result
          .alreadyCancelled,
    }
  );

  return {
    processed:
      true,

    action:
      'cancelled',

    orderId:
      result.orderId,

    alreadyCancelled:
      result
        .alreadyCancelled,
  };
}