# Venues Admin API

Mantenimiento de sedes/venues del panel administrativo.

Todas las rutas son **privadas**: requieren `Authorization: Bearer <token>`.

## POST /api/v1/admin/venues

- **Método:** POST
- **Ruta:** `/api/v1/admin/venues`
- **¿Es público?:** No
- **Rol requerido:** `Admin`, `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Crea una nueva sede sin localidades ni asientos (se agregan luego con PUT).

### Payload

```json
{
  "name": "Estadio Luna Park",
  "viewBox": {
    "width": 1000,
    "height": 800
  },
  "backgroundImage": "https://...|data:image/png;base64,...",
  "snapToGrid": true,
  "gridSize": 2,
  "currencyCode": "GTQ"
}
```

### Response (201)
Devuelve la sede completa creada (mismo formato que `GET /api/v1/admin/venues/:id`).

### Errores
- `400 VALIDATION_ERROR`, `404` si la moneda no existe, `409 CONFLICT` si el slug ya existe.

---

## GET /api/v1/admin/venues

- **Método:** GET
- **Ruta:** `/api/v1/admin/venues`
- **¿Es público?:** No
- **Rol requerido:** `Admin`, `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Lista sedes con paginación y filtros.

### Query params
| Parámetro | Ejemplo | Descripción |
|-----------|---------|-------------|
| `page` | `1` | Página (>= 1) |
| `limit` | `20` | Tamaño de página (1 a 100) |
| `sort` | `-createdAt` | Campos: `createdAt`, `updatedAt`, `name`, `slug`, `publishedAt` |
| `filter[published]` | `true` | Filtra por publicada |
| `filter[city]` | `Guatemala` | Filtra por ciudad |
| `filter[countryCode]` | `GT` | Filtra por país |

### Response (200)

```json
{
  "data": [
    {
      "id": "c5f34a2a-...",
      "slug": "estadio-luna-park",
      "name": "Estadio Luna Park",
      "description": null,
      "city": null,
      "addressLine": null,
      "countryCode": null,
      "isPublished": false,
      "publishedAt": null,
      "createdAt": "2026-08-09T10:00:00.000Z",
      "updatedAt": "2026-08-09T10:00:00.000Z",
      "version": 1
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "hasMore": false
  }
}
```

---

## GET /api/v1/admin/venues/:id

- **Método:** GET
- **Ruta:** `/api/v1/admin/venues/:id`
- **¿Es público?:** No
- **Rol requerido:** `Admin`, `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Devuelve una sede completa por UUID (incluye localidades y asientos).

### Response (200)

```json
{
  "id": "c5f34a2a-...",
  "slug": "estadio-luna-park",
  "name": "Estadio Luna Park",
  "viewBox": { "width": 1000, "height": 800 },
  "snapToGrid": true,
  "gridSize": 2,
  "currency": { "id": 1, "code": "GTQ", "symbol": "Q" },
  "localities": [],
  "decorations": [],
  "version": 1
}
```

### Errores
- `404 NOT_FOUND`.

---

## PUT /api/v1/admin/venues/:id

- **Método:** PUT
- **Ruta:** `/api/v1/admin/venues/:id`
- **¿Es público?:** No
- **Rol requerido:** `Admin`, `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Reemplaza el estado completo de la sede (datos + localidades + asientos + decoraciones). Incluye control de concurrencia optimista por `version`.

### Payload (resumido)

```json
{
  "id": "c5f34a2a-...",
  "name": "Estadio Luna Park",
  "description": "Estadio principal",
  "city": "Ciudad de Guatemala",
  "addressLine": "Av. de la Reforma 12",
  "countryCode": "GT",
  "viewBox": { "width": 1000, "height": 800 },
  "snapToGrid": true,
  "gridSize": 2,
  "currency": { "code": "GTQ" },
  "localities": [
    {
      "id": "a1b2c3d4-...",
      "name": "Platea",
      "description": null,
      "type": "seated",
      "color": "#FF0000",
      "sortOrder": 1,
      "defaultPriceCents": 15000,
      "capacity": null,
      "polygon": null,
      "rounded": false,
      "roundedRadius": null,
      "fillStyle": "solid",
      "version": 1,
      "seats": [
        {
          "id": "e5f6a7b8-...",
          "label": "A1",
          "posX": 10,
          "posY": 20,
          "rowLabel": "A",
          "colLabel": "1",
          "displayOrder": 1,
          "status": "available",
          "notes": null,
          "version": 1
        }
      ]
    }
  ],
  "decorations": [
    {
      "id": "c9d8e7f6-...",
      "kind": "stage",
      "label": "Escenario",
      "x": 500,
      "y": 100,
      "width": 200,
      "height": 50,
      "color": "#333333",
      "borderStyle": "solid"
    }
  ],
  "version": 1
}
```

### Response (200)
Devuelve la sede completa actualizada.

### Errores
- `404 NOT_FOUND`, `409 VERSION_CONFLICT`, `400 VALIDATION_ERROR`.

---

## POST /api/v1/admin/venues/:id/publish

- **Método:** POST
- **Ruta:** `/api/v1/admin/venues/:id/publish`
- **¿Es público?:** No
- **Rol requerido:** `Admin`, `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Publica una sede (queda visible en la página pública).

### Response (200)
Devuelve la sede actualizada con `isPublished: true` y `publishedAt`.

---

## POST /api/v1/admin/venues/:id/unpublish

- **Método:** POST
- **Ruta:** `/api/v1/admin/venues/:id/unpublish`
- **¿Es público?:** No
- **Rol requerido:** `Admin`, `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Devuelve la sede a estado borrador. Conserva `publishedAt` y `publishedById` para auditoría.

### Response (200)
Devuelve la sede actualizada con `isPublished: false`.

---

## DELETE /api/v1/admin/venues/:id

- **Método:** DELETE
- **Ruta:** `/api/v1/admin/venues/:id`
- **¿Es público?:** No
- **Rol requerido:** solo `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Eliminación lógica (soft delete) de la sede.

### Response (204)
Sin cuerpo.

### Errores
- `404 NOT_FOUND`.