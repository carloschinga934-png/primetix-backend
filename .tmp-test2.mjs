import dotenv from 'dotenv'; dotenv.config();
import { randomUUID } from 'crypto';
import { connectDB, closeDB } from './src/config/db.js';
import { INSERT_ORDER_WITH_ITEMS, CONFIRM_ORDER_PAID } from './src/database/queries/checkoutQueries.js';

await connectDB();
const orderId = randomUUID();
try {
  const r = await INSERT_ORDER_WITH_ITEMS({
    orderId,
    code: 'NEON-ABC12345',
    eventId: 'D964D63E-76A8-46D0-8046-B0FFAF96B4F9',
    orderStatusId: 1,
    currencyId: 1,
    subtotalCents: 100000,
    discountCents: 0,
    feeCents: 8000,
    taxCents: 0,
    totalCents: 108000,
    sourceChannel: 'primetix-web',
    metadataJson: JSON.stringify({ source: 'primetix-web' }),
    expiresAt: new Date(Date.now() + 30*60*1000),
    items: [{
      itemId: randomUUID(),
      sectionTypeId: 2,
      sectionId: 'B935814E-B304-49EE-8085-B20213928E32',
      sectionNameSnapshot: 'VIP Prueba Descuento 2x1',
      sectionColorSnapshot: '#5B21B6',
      quantity: 2,
      seatIdsJson: JSON.stringify(['seat-1-aaa11111','seat-2-bbb22222']),
      seatLabels: null,
      unitPriceCents: 50000,
      subtotalCents: 100000,
      tierId: 'CA8DCCB0-07C9-4F1A-9816-76D4D188D801',
      tierNameSnapshot: 'VIP Discount Test',
      tierCodeSnapshot: 'discount-test-vip',
    }],
  });
  console.log('INSERT OK', JSON.stringify(r));

  const c = await CONFIRM_ORDER_PAID({
    orderId,
    paymentProvider: 'recurrente',
    paymentIntentId: 'in_test_confirm_1',
    checkoutId: 'ch_test_confirm_1',
    paymentMethod: 'card',
    amountPaidCents: 108000,
    metadata: { checkoutId: 'ch_test_confirm_1' },
    currencyCode: 'GTQ',
  });
  console.log('CONFIRM OK', JSON.stringify(c, null, 2));

  const c2 = await CONFIRM_ORDER_PAID({
    orderId,
    paymentProvider: 'recurrente',
    paymentIntentId: 'in_test_confirm_1',
    checkoutId: 'ch_test_confirm_1',
    paymentMethod: 'card',
    amountPaidCents: 108000,
    metadata: {},
    currencyCode: 'GTQ',
  });
  console.log('IDEMPOTENT OK alreadyConfirmed=', c2.alreadyConfirmed, 'tickets=', c2.tickets.length);
} catch (e) {
  console.log('ERROR:', e.message);
  console.log(e.details ?? '');
}
await closeDB();
