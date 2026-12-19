const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const uid = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 21; i++) out += chars[crypto.randomInt(chars.length)];
  return out;
};

let seqCounter = 0;
const nextSeq = () => ++seqCounter;

const bearerAuth = { mode: 'bearer', bearer: { token: '{{token}}' } };
const noneAuth = { mode: 'none' };

const jsonBody = (obj) => ({ mode: 'json', json: JSON.stringify(obj, null, 2) });
const noneBody = { mode: 'none' };

const headerCT = () => ({ uid: uid(), name: 'Content-Type', value: 'application/json', enabled: true });

const req = ({ name, method, url, headers = [], params = [], body = noneBody, auth = noneAuth }) => ({
  type: 'http-request',
  name,
  uid: uid(),
  seq: nextSeq(),
  request: {
    method,
    url,
    headers,
    params,
    body,
    auth
  }
});

const folder = ({ name, items }) => ({
  type: 'folder',
  name,
  uid: uid(),
  seq: nextSeq(),
  root: { meta: { name } },
  items
});

const environment = ({ name, variables }) => ({
  uid: uid(),
  name,
  variables: variables.map((v) => ({ uid: uid(), name: v.name, value: v.value, type: 'text', enabled: true }))
});

const U = {
  baseUrl: '{{baseUrl}}',
  token: '{{token}}',
  userId: '{{userId}}',
  eventId: '{{eventId}}',
  venueId: '{{venueId}}',
  invitationId: '{{invitationId}}',
  discountId: '{{discountId}}',
  slug: '{{slug}}',
  eventSlug: '{{eventSlug}}',
  orderId: '{{orderId}}',
  lookupType: '{{lookupType}}'
};

const items = [];

// Authentication
items.push(folder({
  name: 'Authentication',
  items: [
    req({
      name: 'Login',
      method: 'POST',
      url: `${U.baseUrl}/api/v1/auth/login`,
      headers: [headerCT()],
      body: jsonBody({
        email: 'admin@example.com',
        password: 'secret123',
        role: 'admin'
      }),
      auth: noneAuth
    })
  ]
}));

// Admin / Users
items.push(folder({
  name: 'Admin',
  items: [
    folder({
      name: 'Users',
      items: [
        req({
          name: 'Create User',
          method: 'POST',
          url: `${U.baseUrl}/api/v1/admin/users`,
          headers: [headerCT()],
          body: jsonBody({
            email: 'user@example.com',
            fullName: 'Nombre Apellido',
            password: 'secret123',
            roleId: 1,
            authProvider: 'Local',
            externalId: null,
            isActive: true
          }),
          auth: bearerAuth
        }),
        req({
          name: 'List Users',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/users?page=1&limit=20&sort=-createdAt&filter[isActive]=true`,
          auth: bearerAuth
        }),
        req({
          name: 'List Roles',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/users/roles`,
          auth: bearerAuth
        }),
        req({
          name: 'Get User By ID',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/users/${U.userId}`,
          auth: bearerAuth
        }),
        req({
          name: 'Update User',
          method: 'PUT',
          url: `${U.baseUrl}/api/v1/admin/users/${U.userId}`,
          headers: [headerCT()],
          body: jsonBody({
            fullName: 'Nombre Actualizado',
            roleId: 2,
            isActive: true
          }),
          auth: bearerAuth
        }),
        req({
          name: 'Toggle User Status',
          method: 'PATCH',
          url: `${U.baseUrl}/api/v1/admin/users/${U.userId}/status`,
          headers: [headerCT()],
          body: jsonBody({ isActive: false }),
          auth: bearerAuth
        }),
        req({
          name: 'Reset User Password',
          method: 'PATCH',
          url: `${U.baseUrl}/api/v1/admin/users/${U.userId}/password`,
          headers: [headerCT()],
          body: jsonBody({ password: 'nuevaClave123' }),
          auth: bearerAuth
        }),
        req({
          name: 'Delete User',
          method: 'DELETE',
          url: `${U.baseUrl}/api/v1/admin/users/${U.userId}`,
          auth: bearerAuth
        })
      ]
    }),
    folder({
      name: 'Events',
      items: [
        req({
          name: 'List Admin Events',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/events`,
          auth: bearerAuth
        }),
        req({
          name: 'Get Event Tiers',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/events/${U.eventId}/tiers`,
          auth: bearerAuth
        }),
        req({
          name: 'Get Event Localities',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/events/${U.eventId}/localities`,
          auth: bearerAuth
        }),
        req({
          name: 'Get Event Images',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/events/${U.eventId}/images`,
          auth: bearerAuth
        }),
        req({
          name: 'Create Event',
          method: 'POST',
          url: `${U.baseUrl}/api/v1/admin/events`,
          headers: [headerCT()],
          body: jsonBody({
            venueId: '0a03d0c8-1c4e-4f5a-8c7b-9d2e1f3a4b5c',
            slug: 'mi-evento-2026',
            name: 'Mi Evento 2026',
            description: 'Descripción del evento',
            startsAt: '2026-09-01T20:00:00.000Z',
            endsAt: '2026-09-02T01:00:00.000Z',
            doorsOpenAt: '2026-09-01T19:00:00.000Z',
            saleStartsAt: null,
            saleEndsAt: null,
            eventStatusId: 1,
            currencyId: 1,
            sectionsJson: null,
            decorationsJson: null,
            totalCapacity: 500,
            totalSeats: 500,
            capacityOverride: null,
            venueNameSnapshot: 'Nombre del Recinto',
            promoterId: null,
            categoryId: 1,
            city: 'Ciudad',
            addressLine: 'Dirección',
            coverImageUrl: null,
            inCatalog: false,
            tagline: null,
            tagsJson: null,
            minPriceCents: 10000,
            maxPriceCents: 50000,
            viewersCount: 0
          }),
          auth: bearerAuth
        })
      ]
    }),
    folder({
      name: 'Venues',
      items: [
        req({
          name: 'Create Venue',
          method: 'POST',
          url: `${U.baseUrl}/api/v1/admin/venues`,
          headers: [headerCT()],
          body: jsonBody({
            name: 'Nuevo Recinto',
            viewBox: { width: 1000, height: 600 },
            backgroundImage: null,
            snapToGrid: true,
            gridSize: 2,
            currencyCode: 'GTQ'
          }),
          auth: bearerAuth
        }),
        req({
          name: 'Update Venue',
          method: 'PUT',
          url: `${U.baseUrl}/api/v1/admin/venues/${U.venueId}`,
          headers: [headerCT()],
          body: jsonBody({
            name: 'Recinto Actualizado',
            description: 'Descripción del recinto',
            city: 'Ciudad',
            addressLine: 'Dirección',
            countryCode: 'GT',
            viewBox: { width: 1200, height: 700 },
            snapToGrid: true,
            gridSize: 2,
            localities: [],
            decorations: [],
            version: 1
          }),
          auth: bearerAuth
        }),
        req({
          name: 'Publish Venue',
          method: 'POST',
          url: `${U.baseUrl}/api/v1/admin/venues/${U.venueId}/publish`,
          auth: bearerAuth
        }),
        req({
          name: 'Unpublish Venue',
          method: 'POST',
          url: `${U.baseUrl}/api/v1/admin/venues/${U.venueId}/unpublish`,
          auth: bearerAuth
        }),
        req({
          name: 'List Venues',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/venues?page=1&limit=20&sort=-createdAt&filter[published]=true`,
          auth: bearerAuth
        }),
        req({
          name: 'Get Venue By ID',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/venues/${U.venueId}`,
          auth: bearerAuth
        }),
        req({
          name: 'Delete Venue',
          method: 'DELETE',
          url: `${U.baseUrl}/api/v1/admin/venues/${U.venueId}`,
          auth: bearerAuth
        })
      ]
    }),
    folder({
      name: 'Invitations',
      items: [
        req({
          name: 'Create Invitation',
          method: 'POST',
          url: `${U.baseUrl}/api/v1/admin/invitations`,
          headers: [headerCT()],
          body: jsonBody({
            eventId: '0a03d0c8-1c4e-4f5a-8c7b-9d2e1f3a4b5c',
            identification: '123456789',
            completeName: 'Nombre Completo',
            heAttended: false
          }),
          auth: bearerAuth
        }),
        req({
          name: 'List Invitations',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/invitations?page=1&limit=20&sort=-createdAt`,
          auth: bearerAuth
        }),
        req({
          name: 'Update Invitation',
          method: 'PUT',
          url: `${U.baseUrl}/api/v1/admin/invitations/${U.invitationId}`,
          headers: [headerCT()],
          body: jsonBody({
            identification: '987654321',
            completeName: 'Nombre Actualizado',
            heAttended: true
          }),
          auth: bearerAuth
        }),
        req({
          name: 'Delete Invitation',
          method: 'DELETE',
          url: `${U.baseUrl}/api/v1/admin/invitations/${U.invitationId}`,
          auth: bearerAuth
        })
      ]
    }),
    folder({
      name: 'Discounts',
      items: [
        req({
          name: 'List Discount Events',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/discounts/events?status=on_sale`,
          auth: bearerAuth
        }),
        req({
          name: 'List Discounts',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/discounts?eventId=${U.eventId}&type=percentage&onlyActive=true`,
          auth: bearerAuth
        }),
        req({
          name: 'Get Discount By ID',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/admin/discounts/${U.discountId}`,
          auth: bearerAuth
        }),
        req({
          name: 'Create Discount',
          method: 'POST',
          url: `${U.baseUrl}/api/v1/admin/discounts`,
          headers: [headerCT()],
          body: jsonBody({
            eventId: '0a03d0c8-1c4e-4f5a-8c7b-9d2e1f3a4b5c',
            concept: 'Descuento ejemplo',
            discountType: 'percentage',
            percentageRate: 10,
            fixedAmount: null,
            buyQty: null,
            freeQty: null,
            sectionId: null,
            maxAppPerSale: null,
            startDate: '2026-09-01T00:00:00.000Z',
            endDate: '2026-09-30T23:59:59.000Z',
            salesDescription: '10% de descuento',
            codesTokens: []
          }),
          auth: bearerAuth
        }),
        req({
          name: 'Update Discount',
          method: 'PUT',
          url: `${U.baseUrl}/api/v1/admin/discounts/${U.discountId}`,
          headers: [headerCT()],
          body: jsonBody({
            eventId: '0a03d0c8-1c4e-4f5a-8c7b-9d2e1f3a4b5c',
            concept: 'Descuento actualizado',
            discountType: 'percentage',
            percentageRate: 15,
            fixedAmount: null,
            buyQty: null,
            freeQty: null,
            sectionId: null,
            maxAppPerSale: null,
            startDate: '2026-09-01T00:00:00.000Z',
            endDate: '2026-10-31T23:59:59.000Z',
            salesDescription: '15% de descuento',
            codesTokens: []
          }),
          auth: bearerAuth
        }),
        req({
          name: 'Delete Discount',
          method: 'DELETE',
          url: `${U.baseUrl}/api/v1/admin/discounts/${U.discountId}`,
          auth: bearerAuth
        })
      ]
    })
  ]
}));

// Public
items.push(folder({
  name: 'Public',
  items: [
    folder({
      name: 'Events',
      items: [
        req({
          name: 'List Events',
          method: 'GET',
          url: `${U.baseUrl}/api/public/events?hero=true&catalog=false&page=1&limit=20&sort=startsAt:asc`,
          auth: noneAuth
        }),
        req({
          name: 'Get Public Event By Slug',
          method: 'GET',
          url: `${U.baseUrl}/api/public/events/${U.slug}`,
          auth: noneAuth
        }),
        req({
          name: 'Get Public Event Tiers',
          method: 'GET',
          url: `${U.baseUrl}/api/public/events/${U.slug}/tiers`,
          auth: noneAuth
        }),
        req({
          name: 'Get Public Event Images',
          method: 'GET',
          url: `${U.baseUrl}/api/public/events/${U.slug}/images`,
          auth: noneAuth
        }),
        req({
          name: 'Get Event Embed',
          method: 'GET',
          url: `${U.baseUrl}/api/public/embed/${U.eventSlug}?nocache=false`,
          auth: noneAuth
        })
      ]
    }),
    folder({
      name: 'Discounts',
      items: [
        req({
          name: 'Get Public Event Discounts',
          method: 'GET',
          url: `${U.baseUrl}/api/public/events/${U.slug}/discounts?type=percentage`,
          auth: noneAuth
        }),
        req({
          name: 'Validate Discount',
          method: 'POST',
          url: `${U.baseUrl}/api/public/checkout/discounts/validate`,
          headers: [headerCT()],
          body: jsonBody({
            eventSlug: 'mi-evento-2026',
            code: 'CODIGO10',
            items: [
              { sectionId: '0a03d0c8-1c4e-4f5a-8c7b-9d2e1f3a4b5c', quantity: 2 }
            ]
          }),
          auth: noneAuth
        }),
        req({
          name: 'Redeem Discount',
          method: 'POST',
          url: `${U.baseUrl}/api/public/checkout/orders/${U.orderId}/discount-redeem`,
          headers: [headerCT()],
          body: jsonBody({
            code: 'CODIGO10',
            items: [
              { sectionId: '0a03d0c8-1c4e-4f5a-8c7b-9d2e1f3a4b5c', quantity: 2 }
            ]
          }),
          auth: noneAuth
        })
      ]
    }),
    folder({
      name: 'Lookups',
      items: [
        req({
          name: 'Get Lookup',
          method: 'GET',
          url: `${U.baseUrl}/api/v1/lookups/${U.lookupType}`,
          auth: noneAuth
        })
      ]
    }),
    folder({
      name: 'Stats',
      items: [
        req({
          name: 'Get Stats',
          method: 'GET',
          url: `${U.baseUrl}/api/public/stats`,
          auth: noneAuth
        })
      ]
    }),
    folder({
      name: 'Sponsors',
      items: [
        req({
          name: 'Get Sponsors',
          method: 'GET',
          url: `${U.baseUrl}/api/public/sponsors/`,
          auth: noneAuth
        })
      ]
    }),
    folder({
      name: 'Categories',
      items: [
        req({
          name: 'Get Categories',
          method: 'GET',
          url: `${U.baseUrl}/api/public/categories/`,
          auth: noneAuth
        })
      ]
    })
  ]
}));

const collection = {
  version: '1',
  name: 'Primetix API',
  uid: uid(),
  items,
  environments: [
    environment({
      name: 'local',
      variables: [
        { name: 'baseUrl', value: 'http://localhost:4005' },
        { name: 'token', value: '' }
      ]
    })
  ]
};

const outPath = path.join(__dirname, '..', 'Primetix_API_export.json');
fs.writeFileSync(outPath, JSON.stringify(collection, null, 2));

const count = JSON.stringify(collection).match(/"type":"http-request"/g).length;
console.log('OK - requests:', count);
console.log('File:', outPath);
