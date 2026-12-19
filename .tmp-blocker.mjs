import dotenv from 'dotenv'; dotenv.config();
import { randomUUID } from 'crypto';
import { connectDB } from './src/config/db.js';
import { INSERT_ORDER_WITH_ITEMS, CONFIRM_ORDER_PAID } from './src/database/queries/checkoutQueries.js';

const orderId = randomUUID();
await connectDB();
await INSERT_ORDER_WITH_ITEMS({
  orderId, code: 'BLK-1', eventId: 'D964D63E-76A8-46D0-8046-B0FFAF96B4F9',
  orderStatusId: 1, currencyId: 1, subtotalCents: 50000, discountCents: 0, feeCents: 4000,
  taxCents: 0, totalCents: 54000, sourceChannel: 'blk-test', metadataJson: JSON.stringify({}), expiresAt: null,
  items: [{ itemId: randomUUID(), sectionTypeId: 2, sectionId: 'B935814E-B304-49EE-8085-B20213928E32',
    sectionNameSnapshot: 'VIP', sectionColorSnapshot: '#5B21B6', quantity: 1,
    seatIdsJson: JSON.stringify(['seat-blk-1']), seatLabels: null, unitPriceCents: 50000,
    subtotalCents: 50000, tierId: 'CA8DCCB0-07C9-4F1A-9816-76D4D188D801',
    tierNameSnapshot: 'VIP', tierCodeSnapshot: 'discount-test-vip' }],
});
console.log('ORDER_ID=' + orderId);
CONFIRM_ORDER_PAID({ orderId, paymentProvider: 'recurrente', paymentIntentId: 'in_blk', checkoutId: 'ch_blk', paymentMethod: 'card', amountPaidCents: 54000, metadata: {}, currencyCode: 'GTQ' })
  .then(c => { console.log('CONFIRM OK tickets=', c.tickets.length); process.exit(0); })
  .catch(e => { console.log('CONFIRM ERROR:', e.message); process.exit(1); });
