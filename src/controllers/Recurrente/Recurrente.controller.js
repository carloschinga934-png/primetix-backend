import {
  processWebhook,
  verifyWebhookSignature,
} from '../../services/Recurrente/Recurrente.service.js';

/**
 * POST /api/webhooks/recurrente
 */
export async function webhook(
  req,
  res,
  next
) {
  try {
    if (
      !Buffer.isBuffer(
        req.body
      )
    ) {
      return res
        .status(400)
        .json({
          ok: false,
          message:
            'Webhook body must be raw',
        });
    }

    const rawBody =
      req.body.toString(
        'utf8'
      );

    const valid =
      verifyWebhookSignature(
        rawBody,
        req.headers
      );

    if (!valid) {
      console.warn(
        '[recurrente/webhook] invalid signature'
      );

      return res
        .status(400)
        .json({
          ok: false,
          message:
            'Invalid webhook signature',
        });
    }

    let payload;

    try {
      payload =
        JSON.parse(
          rawBody
        );
    } catch {
      return res
        .status(400)
        .json({
          ok: false,
          message:
            'Invalid JSON payload',
        });
    }

    const result =
      await processWebhook(
        payload
      );

    return res
      .status(200)
      .json({
        ok: true,
        data: result,
      });
  } catch (error) {
    return next(error);
  }
}