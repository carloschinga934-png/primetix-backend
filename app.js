import express from 'express';
import cors from 'cors';

import authRoutes from './src/routes/auth.routes.js';
import eventRoutes from './src/routes/Event/Event.routes.js';
import publicEventRoutes from './src/routes/Event/PublicEvent.routes.js';

import venueRoutes from './src/routes/Venue/Venue.routes.js';
import publicVenueRoutes from './src/routes/Venue/PublicVenue.routes.js';

import userRoutes from './src/routes/User/User.routes.js';
import lookupRoutes from './src/routes/Lookup/Lookup.routes.js';
import invitationRoutes from './src/routes/Invitation/Invitation.routes.js';

/* =========================================================
 * RECURRENTE
 * ======================================================= */

import recurrenteWebhookRoutes
  from './src/routes/Recurrente/Recurrente.routes.js';

/* =========================================================
 * DASHBOARD
 * ======================================================= */

import dashboardRoutes
  from './src/routes/Dashboard/Dashboard.routes.js';

/* =========================================================
 * REPORTS
 * ======================================================= */

import reportRoutes
  from './src/routes/Report/Report.routes.js';

/* =========================================================
 * SALES
 * ======================================================= */

import salesRoutes
  from './src/routes/Sales/Sales.routes.js';

/* =========================================================
 * TICKETS
 * ======================================================= */

import ticketRoutes
  from './src/routes/Ticket/Ticket.routes.js';

/**
 * Customer-facing ticket routes.
 *
 * Separate from administrative
 * ticket management.
 */
import customerTicketRoutes
  from './src/routes/Ticket/CustomerTicket.routes.js';

/**
 * Customer-facing ticket transfer routes.
 *
 * Handles:
 *
 * - create transfer
 * - sent transfers
 * - received transfers
 * - accept transfer
 * - cancel transfer
 */
import customerTicketTransferRoutes
  from './src/routes/Ticket/CustomerTicketTransfer.routes.js';

/* =========================================================
 * TICKET SCANS
 * ======================================================= */

import ticketScanRoutes
  from './src/routes/TicketScan/TicketScan.routes.js';

/* =========================================================
 * PERMISSIONS
 * ======================================================= */

import permissionRoutes
  from './src/routes/Permission/Permission.routes.js';

/* =========================================================
 * ERROR HANDLER
 * ======================================================= */

import {
  errorHandler,
} from './src/middlewares/errorHandler.js';

/* =========================================================
 * OTHER ROUTES
 * ======================================================= */

import statsRoutes
  from './src/routes/Stats/Stats.routes.js';

import sponsorsRoutes
  from './src/routes/Sponsors/Sponsors.routes.js';

import categoryRoutes
  from './src/routes/Category/Category.routes.js';

import discountRoutes
  from './src/routes/Discount/Discount.routes.js';

import publicDiscountRoutes
  from './src/routes/Discount/PublicDiscount.routes.js';
import newsRoutes
  from './src/routes/News/News.routes.js';

import publicNewsRoutes
  from './src/routes/News/PublicNews.routes.js';

import publicCheckoutRoutes
  from './src/routes/Checkout/PublicCheckout.routes.js';

/* =========================================================
 * APP
 * ======================================================= */

const app =
  express();

app.set(
  'trust proxy',
  1
);

/**
 * Parses nested query parameters such as:
 *
 * filter[published]=false
 *
 * into:
 *
 * req.query.filter.published
 */
app.set(
  'query parser',
  'extended'
);

/* =========================================================
 * CORS
 * ======================================================= */

/**
 * Cross-origin resource sharing configuration.
 */
app.use(
  cors({
    origin:
      '*',

    methods: [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',

      /**
       * Internal server-to-server headers.
       *
       * These are used by the Primetix frontend
       * BFF when communicating with customer
       * endpoints in the backend.
       */
      'x-auth0-subject',
      'x-primetix-internal-key',

      /**
       * Recurrente / Svix webhook headers.
       */
      'svix-id',
      'svix-timestamp',
      'svix-signature',
    ],

    credentials:
      false,
  })
);

/* =========================================================
 * RECURRENTE WEBHOOKS
 * ======================================================= */

/**
 * IMPORTANT:
 *
 * Recurrente signs the EXACT bytes received.
 *
 * Therefore this webhook MUST be registered
 * before any express.json() middleware touches
 * the request body.
 *
 * Recurrente.routes.js uses:
 *
 * express.raw({
 *   type: 'application/json'
 * })
 *
 * Public endpoint:
 *
 * POST /api/webhooks/recurrente
 */
app.use(
  '/api/webhooks',
  recurrenteWebhookRoutes
);

/* =========================================================
 * BODY PARSERS
 * ======================================================= */

/**
 * Normal JSON/urlencoded parsers used by
 * the rest of the application.
 *
 * Do NOT move these above the Recurrente
 * webhook route.
 */
const jsonParser =
  express.json({
    limit:
      '50mb',
  });

const urlEncodedParser =
  express.urlencoded({
    limit:
      '50mb',

    extended:
      true,
  });

/* =========================================================
 * HEALTH CHECK
 * ======================================================= */

/**
 * Health check.
 */
app.get(
  '/',
  (
    req,
    res
  ) => {
    return res.sendStatus(
      200
    );
  }
);

/* =========================================================
 * AUTH
 * ======================================================= */

/**
 * Authentication routes.
 *
 * Base path:
 *
 * /api/v1/auth
 */
app.use(
  '/api/v1/auth',
  jsonParser,
  urlEncodedParser,
  authRoutes
);

/* =========================================================
 * PUBLIC ROUTES
 * ======================================================= */

/**
 * Public discount routes.
 *
 * Base path:
 *
 * /api/public
 */
app.use(
  '/api/public',
  jsonParser,
  urlEncodedParser,
  publicDiscountRoutes
);

/**
 * Public checkout routes.
 *
 * Base path:
 *
 * /api/public
 *
 * Current endpoints:
 *
 * POST
 * /api/public/checkout/orders
 *
 * POST
 * /api/public/checkout/orders/:orderId/customer
 *
 * POST
 * /api/public/checkout/orders/:orderId/confirm
 *
 * POST
 * /api/public/checkout/orders/:orderId/cancel
 */
app.use(
  '/api/public',
  jsonParser,
  urlEncodedParser,
  publicCheckoutRoutes
);

/**
 * Public landing event routes.
 *
 * Base path:
 *
 * /api/public
 */
app.use(
  '/api/public',
  jsonParser,
  urlEncodedParser,
  publicEventRoutes
);

/**
 * Public landing statistics.
 *
 * Base path:
 *
 * /api/public
 */
app.use(
  '/api/public',
  jsonParser,
  urlEncodedParser,
  statsRoutes
);

/**
 * Public sponsors.
 *
 * Base path:
 *
 * /api/public/sponsors
 */
app.use(
  '/api/public/sponsors',
  sponsorsRoutes
);

/**
 * Public categories.
 *
 * Base path:
 *
 * /api/public/categories
 */
app.use(
  '/api/public/categories',
  categoryRoutes
);

/* =========================================================
 * CUSTOMER ROUTES
 * ======================================================= */

/**
 * Customer ticket routes.
 *
 * Base path:
 *
 * /api/v1/customer
 *
 * Endpoint:
 *
 * GET /api/v1/customer/tickets
 *
 * CustomerId is NOT supplied
 * by the frontend.
 *
 * Customer ownership is resolved through:
 *
 * Auth0Subject
 * -> Customers.Id
 * -> Tickets.CustomerId
 */
app.use(
  '/api/v1/customer',
  jsonParser,
  urlEncodedParser,
  customerTicketRoutes
);

/**
 * Customer ticket transfer routes.
 *
 * Base path:
 *
 * /api/v1/customer
 *
 * Endpoints:
 *
 * POST
 * /api/v1/customer/ticket-transfers
 *
 * GET
 * /api/v1/customer/ticket-transfers/sent
 *
 * GET
 * /api/v1/customer/ticket-transfers/received
 *
 * POST
 * /api/v1/customer/ticket-transfers/:transferId/accept
 *
 * POST
 * /api/v1/customer/ticket-transfers/:transferId/cancel
 *
 * SECURITY:
 *
 * Auth0Subject is supplied only by trusted
 * Primetix server-side code.
 *
 * The browser must never be trusted to
 * determine ticket ownership.
 */
app.use(
  '/api/v1/customer',
  jsonParser,
  urlEncodedParser,
  customerTicketTransferRoutes
);

/* =========================================================
 * ADMIN ROUTES
 * ======================================================= */

/**
 * Administrative discount routes.
 *
 * Base path:
 *
 * /api/v1/admin
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  discountRoutes
);

/**
 * Administrative event routes.
 *
 * Base path:
 *
 * /api/v1/admin
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  eventRoutes
);

/* =========================================================
 * DASHBOARD
 * ======================================================= */

/**
 * Administrative dashboard routes.
 *
 * Base path:
 *
 * /api/v1/admin
 *
 * Current endpoint:
 *
 * GET /api/v1/admin/dashboard/metrics
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  dashboardRoutes
);

/* =========================================================
 * REPORTS
 * ======================================================= */

/**
 * Administrative report routes.
 *
 * Base path:
 *
 * /api/v1/admin
 *
 * Current endpoint:
 *
 * GET /api/v1/admin/reports
 *
 * Optional query params:
 *
 * - eventId
 * - dateFrom
 * - dateTo
 *
 * Permission:
 *
 * reports.read
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  reportRoutes
);

/* =========================================================
 * SALES
 * ======================================================= */

/**
 * Administrative sales routes.
 *
 * Base path:
 *
 * /api/v1/admin
 *
 * Current endpoints:
 *
 * GET   /api/v1/admin/sales/events
 * GET   /api/v1/admin/sales
 * GET   /api/v1/admin/sales/:saleId
 * PATCH /api/v1/admin/sales/:saleId/cancel
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  salesRoutes
);

/* =========================================================
 * ADMIN TICKETS
 * ======================================================= */

/**
 * Administrative ticket routes.
 *
 * Base path:
 *
 * /api/v1/admin
 *
 * Current endpoints:
 *
 * GET /api/v1/admin/tickets/events
 * GET /api/v1/admin/tickets
 * GET /api/v1/admin/tickets/:ticketId
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  ticketRoutes
);

/* =========================================================
 * TICKET SCANS
 * ======================================================= */

/**
 * Administrative ticket scan routes.
 *
 * Base path:
 *
 * /api/v1/admin
 *
 * Current endpoints:
 *
 * POST /api/v1/admin/ticket-scans/validate
 * GET  /api/v1/admin/ticket-scans/events
 * GET  /api/v1/admin/ticket-scans
 * GET  /api/v1/admin/ticket-scans/:scanId
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  ticketScanRoutes
);

/* =========================================================
 * VENUES
 * ======================================================= */

/**
 * Administrative venue routes.
 *
 * Base path:
 *
 * /api/v1/admin
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  venueRoutes
);

/* =========================================================
 * USERS
 * ======================================================= */

/**
 * Administrative user routes.
 *
 * Base path:
 *
 * /api/v1/admin
 *
 * Current endpoints:
 *
 * POST   /api/v1/admin/users
 * GET    /api/v1/admin/users
 * GET    /api/v1/admin/users/roles
 * GET    /api/v1/admin/users/:id
 * PUT    /api/v1/admin/users/:id
 * PATCH  /api/v1/admin/users/:id/status
 * PATCH  /api/v1/admin/users/:id/password
 * DELETE /api/v1/admin/users/:id
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  userRoutes
);

/* =========================================================
 * PERMISSIONS
 * ======================================================= */

/**
 * Administrative role/module permission routes.
 *
 * Base path:
 *
 * /api/v1/admin
 *
 * Endpoints:
 *
 * GET /api/v1/admin/permissions
 *
 * GET /api/v1/admin/permissions/me
 *
 * GET /api/v1/admin/permissions/roles/:roleId
 *
 * PUT /api/v1/admin/permissions/roles/:roleId
 *
 * These endpoints are used by:
 *
 * Administración
 * └── Permisos
 *
 * Only super_admin can administer
 * the role permission matrix.
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  permissionRoutes
);

/* =========================================================
 * INVITATIONS / GUESTS
 * ======================================================= */

/**
 * Administrative invitation routes.
 *
 * Base path:
 *
 * /api/v1/admin
 */
app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  invitationRoutes
);

/* =========================================================
 * API V1 PUBLIC ROUTES
 * ======================================================= */

/**
 * Public event and embed routes.
 *
 * Base path:
 *
 * /api/v1
 */
app.use(
  '/api/v1',
  jsonParser,
  urlEncodedParser,
  publicEventRoutes
);

/**
 * Public venue routes.
 *
 * Base path:
 *
 * /api/v1
 *
 * Current endpoint:
 *
 * GET
 * /api/v1/public/venues/:department/:municipality/:slug
 */
app.use(
  '/api/v1',
  jsonParser,
  urlEncodedParser,
  publicVenueRoutes
);

/**
 * Public lookup routes.
 *
 * Base path:
 *
 * /api/v1
 */
app.use(
  '/api/v1',
  jsonParser,
  urlEncodedParser,
  lookupRoutes
);


/* =========================================================
 * NEWS
 * ======================================================= */

app.use(
  '/api/v1/admin',
  jsonParser,
  urlEncodedParser,
  newsRoutes
);

app.use(
  '/api/v1',
  jsonParser,
  urlEncodedParser,
  publicNewsRoutes
);
/* =========================================================
 * 404
 * ======================================================= */

/**
 * Handles requests for routes that do not exist.
 *
 * This middleware must be registered after
 * all routes and before the global error handler.
 */
app.use(
  (
    req,
    res,
    next
  ) => {
    const error =
      new Error(
        `Route not found: ${req.method} ${req.originalUrl}`
      );

    error.status =
      404;

    error.code =
      'NOT_FOUND';

    return next(
      error
    );
  }
);

/* =========================================================
 * GLOBAL ERROR HANDLER
 * ======================================================= */

/**
 * Global error handler.
 *
 * This must always be the last middleware.
 */
app.use(
  errorHandler
);

export default app;