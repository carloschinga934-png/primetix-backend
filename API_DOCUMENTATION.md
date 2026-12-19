# Primetix Backend — API Documentation

## 1. Objetivo

Este documento resume las APIs actualmente expuestas por el backend de Primetix y documenta el trabajo realizado sobre los módulos de eventos, venues, invitaciones, usuarios, lookups, estadísticas, sponsors, categorías y autenticación.

También incluye las decisiones técnicas tomadas para:

- detalle público de eventos;
- tiers/localidades y precios;
- galería pública de eventos;
- `seatmapSlug`;
- políticas de evento (`EventPolicies`);
- validaciones;
- control de acceso por roles;
- rate limiting;
- manejo de errores;
- migraciones asociadas.

> **Base URL local usada en pruebas:** `http://localhost:4005`

---

# 2. Resumen de prefijos

El archivo principal de la aplicación monta los routers con los siguientes prefijos:

| Grupo | Prefijo |
|---|---|
| Autenticación | `/api/v1/auth` |
| API pública | `/api/public` |
| API administrativa | `/api/v1/admin` |
| API v1 pública/legacy | `/api/v1` |

`PublicEvent.routes.js` está montado bajo dos prefijos:

- `/api/public`
- `/api/v1`

Por ello, varias rutas públicas de eventos/embed están disponibles bajo ambos prefijos.

---

# 3. Autenticación

## POST `/api/v1/auth/login`

Autentica un usuario del sistema.

### Acceso

Público.

### Middlewares

- `apiLimiter`
- `validateSchema(loginSchema)`

### Controlador

`authController.login`

---

# 4. Eventos — API pública

## GET `/api/public/events`

Obtiene el catálogo público de eventos.

También está disponible mediante:

```http
GET /api/v1/events
```

### Acceso

Público.

### Rate limit

- 120 solicitudes por minuto.

### Validación

`listEventsQuerySchema`

### Query params soportados

La lógica del servicio admite:

| Parámetro | Descripción |
|---|---|
| `page` | Página solicitada |
| `limit` | Cantidad de registros por página |
| `category` | Filtra por código de categoría |
| `promoter` | Filtra por slug de promotor |
| `city` | Filtra por ciudad |
| `fromDate` | Fecha mínima de inicio |
| `toDate` | Fecha máxima de inicio |
| `q` | Búsqueda por nombre/descripción |
| `sort` | Ordenamiento |
| `hero` | Activa respuesta de eventos hero |
| `catalog` | Activa respuesta de catálogo |

### Ordenamientos soportados

```text
startsAt:asc
startsAt:desc
viewers:desc
```

### Filtros base del listado público

El listado público considera eventos:

- no eliminados;
- incluidos en catálogo;
- en estado de venta;
- compatibles con los filtros recibidos.

### Respuesta paginada

La respuesta estándar incluye:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "hasMore": false
  }
}
```

---

## GET `/api/public/events?hero=true`

Devuelve eventos destinados al hero de la landing.

### Datos principales

- slug;
- nombre;
- categoría;
- estado;
- imagen hero;
- fechas;
- venue;
- ciudad;
- descripción;
- tagline;
- viewers;
- precio mínimo;
- moneda.

### Criterios relevantes

Se consultan imágenes activas con `Kind = 'hero'` y eventos disponibles dentro de su periodo de venta.

---

## GET `/api/public/events?catalog=true`

Devuelve el catálogo público orientado a cards/listado.

### Soporta

```http
GET /api/public/events?catalog=true&category=concerts
```

### Datos principales

- slug;
- nombre;
- categoría;
- código de categoría;
- estado;
- cover;
- fechas;
- venue;
- ciudad;
- dirección;
- descripción;
- tagline;
- viewers;
- precios;
- tags;
- moneda.

---

# 5. Detalle público de evento

## GET `/api/public/events/:slug`

Obtiene la información base del evento para la página de detalle.

### Acceso

Público.

### Rate limit

120 solicitudes por minuto.

### Validación

`getPublicEventSlugParamsSchema`

### Path param

| Parámetro | Tipo | Descripción |
|---|---|---|
| `slug` | string | Slug público del evento |

### Información devuelta

- slug;
- nombre;
- categoría;
- código de categoría;
- estado;
- fechas;
- hora de apertura de puertas;
- badge de ubicación;
- venue;
- `seatmapSlug`;
- ciudad;
- dirección;
- descripción;
- tagline;
- viewers;
- tags;
- precio mínimo;
- precio máximo;
- disponibilidad en catálogo;
- símbolo de moneda;
- código de moneda;
- imagen cover;
- alt del cover;
- policies.

### Ejemplo de respuesta

```json
{
  "ok": true,
  "data": {
    "slug": "neon-nights-2026-publico-2",
    "name": "Neon Nights Festival '26",
    "category": "Conciertos",
    "categoryCode": "concerts",
    "status": "En venta",
    "startsAt": "2026-10-15T20:00:00.000Z",
    "endsAt": "2026-10-15T23:59:00.000Z",
    "doorsOpenAt": "2026-10-15T19:00:00.000Z",
    "badgeLoc": "ESTADIO LUNA PARK (TEST)",
    "venue": "Estadio Luna Park (Test)",
    "seatmapSlug": "venue-test-001",
    "city": "Buenos Aires",
    "address": "Av. Libertador 1234, Palermo",
    "description": "El festival de música electrónica más esperado del año",
    "tagline": "La noche que iluminará la ciudad",
    "viewersCount": 0,
    "tags": [
      "Electrónica",
      "Festival",
      "Internacional"
    ],
    "minPriceCents": 25000,
    "maxPriceCents": 150000,
    "inCatalog": true,
    "currencySymbol": "Q",
    "currencyCode": "GTQ",
    "coverImageUrl": null,
    "coverImageAlt": null,
    "policies": []
  }
}
```

### Error cuando no existe

```json
{
  "error": {
    "code": "EVENT_NOT_FOUND",
    "message": "Event not found"
  }
}
```

HTTP:

```text
404
```

---

# 6. `seatmapSlug`

Inicialmente se detectó que `Events` no dispone de una columna propia `SeatmapSlug`.

Se evaluaron dos alternativas:

1. agregar `SeatmapSlug` a `Events`;
2. mapear el slug del venue desde la capa API.

Se implementó la segunda opción:

```text
Venues.Slug → seatmapSlug
```

La query pública del detalle incluye:

```sql
v.Slug AS seatmapSlug
```

Esto evita modificar innecesariamente el modelo `Events`.

---

# 7. Policies — “Antes de asistir”

Las políticas estaban planteadas originalmente como información hardcodeada en frontend.

Para hacerlas data-driven se creó:

```text
dbo.EventPolicies
```

El endpoint de detalle:

```http
GET /api/public/events/:slug
```

incluye ahora:

```json
"policies": [
  {
    "title": "Ingreso",
    "description": "Presenta tu entrada digital al ingresar al evento.",
    "displayOrder": 1
  }
]
```

Si el evento no tiene políticas activas:

```json
"policies": []
```

---

# 8. Migración `EventPolicies`

Archivo:

```text
src/database/migrations/V021__event_policies.sql
```

### Estructura

```sql
CREATE TABLE dbo.EventPolicies
(
    Id UNIQUEIDENTIFIER NOT NULL
        CONSTRAINT PK_EventPolicies
        PRIMARY KEY
        DEFAULT NEWID(),

    EventId UNIQUEIDENTIFIER NOT NULL,

    Title NVARCHAR(200) NOT NULL,

    Description NVARCHAR(1000) NOT NULL,

    DisplayOrder INT NOT NULL
        CONSTRAINT DF_EventPolicies_DisplayOrder
        DEFAULT (0),

    IsActive BIT NOT NULL
        CONSTRAINT DF_EventPolicies_IsActive
        DEFAULT (1),

    CreatedAt DATETIME2 NOT NULL
        CONSTRAINT DF_EventPolicies_CreatedAt
        DEFAULT SYSUTCDATETIME(),

    CreatedBy UNIQUEIDENTIFIER NULL,

    UpdatedAt DATETIME2 NULL,

    UpdatedBy UNIQUEIDENTIFIER NULL,

    CONSTRAINT FK_EventPolicies_Events
        FOREIGN KEY (EventId)
        REFERENCES dbo.Events(Id)
);
GO

CREATE INDEX IX_EventPolicies_EventId
ON dbo.EventPolicies(EventId);
GO

CREATE INDEX IX_EventPolicies_Event_Active_Order
ON dbo.EventPolicies(
    EventId,
    IsActive,
    DisplayOrder
);
GO
```

### Query asociada

`GET_PUBLIC_EVENT_POLICIES(slug)`

Filtra:

```sql
e.IsDeleted = 0
AND ep.IsActive = 1
```

y ordena por:

```sql
ep.DisplayOrder ASC
```

---

# 9. Tiers públicos

## GET `/api/public/events/:slug/tiers`

Devuelve los tiers/localidades públicas del evento para la sección “Elige tu zona” y el PurchaseCard.

### Acceso

Público.

### Rate limit

120 solicitudes por minuto.

### Datos devueltos

- `id` (`Tiers.Code`);
- nombre;
- descripción;
- tagline;
- precio;
- símbolo de moneda;
- cantidad total;
- máximo por orden;
- display order.

### Ejemplo

```json
{
  "data": [
    {
      "id": "general",
      "name": "General",
      "description": "Entrada general",
      "tagline": "Acceso general",
      "priceCents": 25000,
      "currencySymbol": "Q",
      "totalQuantity": 500,
      "maxPerOrder": 10,
      "displayOrder": 1
    }
  ]
}
```

### Filtros

```sql
e.IsDeleted = 0
AND t.IsActive = 1
AND t.IsPublic = 1
```

### Sin tiers

Es válido responder:

```json
{
  "data": []
}
```

---

# 10. Imágenes públicas

## GET `/api/public/events/:slug/images`

Devuelve la galería del detalle de evento.

### Acceso

Público.

### Rate limit

120 solicitudes por minuto.

### Tipos incluidos

```text
cover
gallery
```

### Orden

El cover siempre se devuelve primero:

```sql
ORDER BY
  CASE
    WHEN ei.Kind = 'cover' THEN 0
    ELSE 1
  END,
  ei.SortOrder ASC
```

### Datos devueltos

- URL;
- alt text;
- MIME type;
- width;
- height.

### Ejemplo

```json
{
  "data": [
    {
      "url": "https://example.com/cover.jpg",
      "altText": "Cover del evento",
      "mimeType": "image/jpeg",
      "width": 1200,
      "height": 600
    },
    {
      "url": "https://example.com/gallery-1.jpg",
      "altText": "Galería 1",
      "mimeType": "image/jpeg",
      "width": 800,
      "height": 600
    }
  ]
}
```

### Sin imágenes

```json
{
  "data": []
}
```

---

# 11. Embed / mapa del evento

## GET `/api/public/embed/:eventSlug`

También está disponible mediante:

```http
GET /api/v1/embed/:eventSlug
```

Devuelve la información necesaria para renderizar el mapa público del evento.

### Acceso

Público.

### Rate limit

60 solicitudes por minuto.

### Validaciones

- `getEventEmbedParamsSchema`
- `getEventEmbedQuerySchema`

### Query param relevante

`nocache`

Cuando:

```text
nocache=true
```

se configura:

```http
Cache-Control: no-store
```

En caso contrario:

```http
Cache-Control: public, max-age=30, s-maxage=60
```

### Validaciones de negocio

El servicio comprueba:

- que el evento exista;
- que esté `on_sale`;
- que las ventas hayan iniciado;
- que las ventas no hayan terminado;
- que el venue esté publicado.

### Posibles errores

```text
EVENT_NOT_FOUND
EVENT_NOT_ON_SALE
VENUE_NOT_PUBLISHED
```

### Información agregada

El embed combina:

- evento;
- venue;
- localities;
- seats;
- tiers;
- relaciones tier/locality;
- inventario;
- promoter;
- currency;
- cartKey.

---

# 12. Estadísticas públicas

## GET `/api/public/stats`

Devuelve estadísticas públicas para la landing.

### Acceso

Público.

### Controlador

`statsController.getPublicStats`

---

# 13. Sponsors públicos

## GET `/api/public/sponsors`

Devuelve sponsors públicos.

### Acceso

Público.

### Controlador

`getSponsors`

---

# 14. Categorías públicas

## GET `/api/public/categories`

Devuelve las categorías públicas.

### Acceso

Público.

### Controlador

`getCategories`

---

# 15. Lookups públicos

## GET `/api/v1/lookups/:type`

Devuelve un lookup público según su tipo.

### Acceso

Público.

### Middleware

`validateLookupType`

### Controlador

`lookupController.getLookup`

---

# 16. Eventos — Admin

## POST `/api/v1/admin/events`

Crea un evento.

### Acceso

Protegido.

### Roles

```text
admin
super_admin
```

### Middlewares

- `validateOrigin`
- `apiLimiter`
- `auth`
- `allowRoles('admin', 'super_admin')`
- `validateSchema(createEventSchema)`

### Conflicto de slug

El servicio traduce conflictos de índice único a:

```text
409 CONFLICT
```

con mensaje equivalente a:

```text
An event with this slug already exists
```

---

# 17. Venues — Admin

## POST `/api/v1/admin/venues`

Crea un venue.

### Roles

- `admin`
- `super_admin`

---

## PUT `/api/v1/admin/venues/:id`

Reemplaza el estado completo de un venue.

### Roles

- `admin`
- `super_admin`

### Validaciones

- `getVenueByIdSchema` en params;
- `updateVenueSchema` en body.

---

## POST `/api/v1/admin/venues/:id/publish`

Publica un venue.

### Roles

- `admin`
- `super_admin`

---

## POST `/api/v1/admin/venues/:id/unpublish`

Regresa un venue a estado draft.

Mantiene información de publicación para auditoría.

### Roles

- `admin`
- `super_admin`

---

## GET `/api/v1/admin/venues`

Devuelve un listado paginado de venues.

### Roles

- `super_admin`
- `admin`
- `editor`

### Sort permitido

```text
createdAt
updatedAt
name
slug
publishedAt
```

### Filtros permitidos

```text
published
q
city
countryCode
```

### Configuración

```text
defaultSort = -createdAt
maxLimit = 100
```

---

## GET `/api/v1/admin/venues/:id`

Obtiene un venue completo por ID.

### Roles

- `super_admin`
- `admin`
- `editor`

---

## DELETE `/api/v1/admin/venues/:id`

Soft-delete de un venue.

### Rol

Solo:

```text
super_admin
```

---

# 18. Invitations — Admin

## POST `/api/v1/admin/invitations`

Crea una invitación.

### Roles

- `admin`
- `super_admin`

### Validación

`createInvitationSchema`

---

## GET `/api/v1/admin/invitations`

Devuelve invitaciones paginadas.

### Roles

- `admin`
- `super_admin`

### Sort permitido

```text
createdAt
updatedAt
completeName
identification
```

### Filtros permitidos

```text
eventId
heAttended
search
```

### Configuración

```text
defaultSort = -createdAt
maxLimit = 100
```

---

## PUT `/api/v1/admin/invitations/:id`

Actualiza una invitación.

### Roles

- `admin`
- `super_admin`

### Validaciones

- `getInvitationByIdSchema`
- `updateInvitationSchema`

---

## DELETE `/api/v1/admin/invitations/:id`

Elimina una invitación.

### Roles

- `admin`
- `super_admin`

### Validación

`getInvitationByIdSchema`

---

# 19. Users — Admin

## POST `/api/v1/admin/users`

Crea un usuario administrador.

### Roles

- `admin`
- `super_admin`

---

## GET `/api/v1/admin/users`

Obtiene listado paginado de usuarios.

### Roles

- `admin`
- `super_admin`

### Sort permitido

```text
createdAt
updatedAt
email
fullName
roleName
lastLoginAt
```

### Filtros permitidos

```text
search
isActive
```

### Configuración

```text
defaultSort = -createdAt
maxLimit = 100
```

---

## GET `/api/v1/admin/users/roles`

Devuelve roles activos.

### Roles

- `admin`
- `super_admin`

---

## GET `/api/v1/admin/users/:id`

Obtiene un usuario por ID.

### Roles

- `admin`
- `super_admin`

---

## PUT `/api/v1/admin/users/:id`

Actualiza un usuario.

### Roles

- `admin`
- `super_admin`

---

## PATCH `/api/v1/admin/users/:id/status`

Activa o desactiva un usuario.

### Roles

- `admin`
- `super_admin`

---

## PATCH `/api/v1/admin/users/:id/password`

Actualiza la contraseña de un usuario administrador.

### Roles

- `admin`
- `super_admin`

---

## DELETE `/api/v1/admin/users/:id`

Soft-delete de un usuario.

### Rol

Solo:

```text
super_admin
```

---

# 20. Seguridad y middlewares

Dependiendo del endpoint se utilizan:

## `auth`

Valida el JWT del usuario autenticado.

## `allowRoles(...)`

Restringe el acceso según rol.

Roles observados:

```text
super_admin
admin
editor
```

## `validateSchema(...)`

Valida:

- body;
- params;
- query.

## `listQuery(...)`

Normaliza paginación, filtros y ordenamiento para listados administrativos.

## `apiLimiter`

Rate limiter general usado, entre otros, en login y creación de eventos.

## `publicEventsLimiter`

Configurado en:

```text
120 requests / 60 segundos
```

## `eventEmbedLimiter`

Configurado en:

```text
60 requests / 60 segundos
```

Cuando se excede:

```text
RATE_LIMIT_EXCEEDED
```

HTTP:

```text
429
```

---

# 21. Manejo de errores

La aplicación posee un middleware final para rutas inexistentes.

Ejemplo:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Route not found: GET /api/..."
  }
}
```

También existe `errorHandler` como middleware global.

Códigos utilizados en las funcionalidades documentadas incluyen:

```text
EVENT_NOT_FOUND
EVENT_NOT_ON_SALE
VENUE_NOT_PUBLISHED
RATE_LIMIT_EXCEEDED
CONFLICT
NOT_FOUND
```

---

# 22. Archivos principales relacionados

## Events

```text
src/controllers/Event/Event.controller.js
src/database/queries/eventQueries.js
src/routes/Event/Event.routes.js
src/routes/Event/PublicEvent.routes.js
src/services/Event/Event.service.js
src/validations/Event.validation.js
```

## Venue

```text
src/routes/Venue/Venue.routes.js
```

## Invitations

```text
src/routes/Invitation/Invitation.routes.js
```

## Users

```text
src/routes/User/User.routes.js
```

## Lookup

```text
src/routes/Lookup/Lookup.routes.js
```

## Stats

```text
src/routes/Stats/Stats.routes.js
```

## Sponsors

```text
src/routes/Sponsors/Sponsors.routes.js
```

## Categories

```text
src/routes/Category/Category.routes.js
```

## Auth

```text
src/routes/auth.routes.js
```

## Migraciones

```text
src/database/migrations/V021__event_policies.sql
```

---

# 23. Pruebas realizadas

Las APIs nuevas de detalle público de eventos fueron probadas mediante Postman y SQL Server.

## Detalle de evento

Probado:

```http
GET /api/public/events/neon-nights-2026-publico-2
```

Resultado:

```text
200 OK
```

Se verificó:

- lookup correcto por slug;
- `seatmapSlug`;
- tags;
- precios;
- moneda;
- cover nullable;
- policies;
- error `EVENT_NOT_FOUND`.

## Tiers

Probado:

```http
GET /api/public/events/neon-nights-2026-publico-2/tiers
```

Se insertaron temporalmente tiers:

```text
general-test
vip-test
```

Se verificó:

- respuesta 200;
- precios;
- currency;
- quantities;
- maxPerOrder;
- displayOrder.

Los datos temporales fueron eliminados después de la prueba.

## Images

Probado:

```http
GET /api/public/events/neon-nights-2026-publico-2/images
```

Se insertaron temporalmente:

```text
1 cover
2 gallery
```

Se verificó que el cover apareciera primero incluso con un `SortOrder` mayor.

Los datos temporales fueron eliminados después de la prueba.

## EventPolicies

Se insertaron temporalmente políticas:

```text
Ingreso
Horario
Objetos permitidos
```

Se verificó:

- lectura desde `EventPolicies`;
- filtrado por `IsActive`;
- orden por `DisplayOrder`;
- integración dentro del detalle del evento.

Los registros temporales fueron eliminados después de la prueba.

---

# 24. Estado del trabajo

Implementaciones verificadas:

```text
GET /api/public/events/:slug
GET /api/public/events/:slug/tiers
GET /api/public/events/:slug/images
seatmapSlug
EventPolicies
```

Además se mantienen documentadas las rutas administrativas y públicas existentes de:

```text
Events
Venues
Invitations
Users
Stats
Sponsors
Categories
Lookups
Auth
```

---

# 25. Git

Los cambios fueron versionados en la rama:

```text
fix/admin-events-venues
```

Al finalizar:

```text
Your branch is up to date with 'origin/fix/admin-events-venues'.
nothing to commit, working tree clean
```

La migración `V022__event_policies.sql` quedó incluida en el repositorio.
---

# 26. Consideraciones

- `seatmapSlug` actualmente se deriva de `Venues.Slug`.
- Las policies son data-driven mediante `dbo.EventPolicies`.
- `coverImageUrl` y `coverImageAlt` pueden ser `null` si el evento no tiene cover activo.
- `/events/:slug/tiers` puede responder `data: []` si no existen tiers públicos activos.
- `/events/:slug/images` puede responder `data: []` si no existen imágenes activas.
- `PublicEvent.routes.js` está montado en `/api/public` y `/api/v1`; por ello deben evitarse cambios futuros que produzcan rutas duplicadas no deseadas.
---

# 27. Descuentos — BackOffice (base de datos)

Se implementó y verificó la estructura de base de datos del módulo de descuentos.

> **Estado actual:** la base de datos y sus migraciones están implementadas. Los endpoints REST de descuentos quedan pendientes de implementación.

## Estructura implementada

```text
dbo.Discounts
dbo.DiscountCodes
dbo.DiscountRedemptions
dbo.vw_Discounts