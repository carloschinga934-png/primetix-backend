# Events API

Endpoints de eventos: creación (dashboard) y catálogo público + embed.

## POST /api/v1/admin/events

- **Método:** POST
- **Ruta:** `/api/v1/admin/events`
- **¿Es público?:** No
- **Rol requerido:** `Admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Crea un nuevo evento asociado a una sede existente.

### Payload (campos principales)

```json
{
  "venueId": "c5f34a2a-...",
  "slug": "evento-2026",
  "name": "Concierto 2026",
  "description": "Descripción del evento",
  "startsAt": "2026-10-15T20:00:00Z",
  "endsAt": "2026-10-16T02:00:00Z",
  "doorsOpenAt": "2026-10-15T18:00:00Z",
  "saleStartsAt": null,
  "saleEndsAt": null,
  "eventStatusId": 1,
  "currencyId": 1,
  "totalCapacity": 100,
  "totalSeats": 90,
  "capacityOverride": null,
  "venueNameSnapshot": "Estadio Luna Park",
  "promoterId": null,
  "categoryId": null,
  "city": null,
  "addressLine": null,
  "coverImageUrl": null,
  "inCatalog": false,
  "tagline": null,
  "tagsJson": null,
  "minPriceCents": null,
  "maxPriceCents": null,
  "viewersCount": 0
}
```

### Response (201)

```json
{
  "ok": true,
  "data": {
    "id": "b7d2e1c4-..."
  }
}
```

### Errores
- `400 VALIDATION_ERROR`, `404` si la sede no existe, `409` si el slug ya existe.

---

## GET /api/v1/events

- **Método:** GET
- **Ruta:** `/api/v1/events`
- **¿Es público?:** Sí
- **Rol requerido:** Ninguno
- **App que la consume:** Página de ventas principal

### Descripción
Devuelve el catálogo público de eventos con paginación y filtros. Rate limit: 120 req/min.

### Query params
| Parámetro | Ejemplo | Descripción |
|-----------|---------|-------------|
| `page` | `1` | Página |
| `limit` | `20` | Tamaño (1 a 50) |
| `category` | `conciertos` | Filtra por categoría |
| `promoter` | `promo-1` | Filtra por promotor |
| `city` | `Guatemala` | Filtra por ciudad |
| `fromDate` | `2026-10-01` | Desde fecha |
| `toDate` | `2026-12-01` | Hasta fecha |
| `q` | `luna` | Búsqueda por texto |
| `sort` | `startsAt:asc` | `startsAt:asc` | `startsAt:desc` | `viewers:desc` |

### Response (200)
Lista de eventos con estructura `{ data, meta }` similar a los demás listados.

---

## GET /api/v1/embed/:eventSlug

- **Método:** GET
- **Ruta:** `/api/v1/embed/:eventSlug`
- **¿Es público?:** Sí
- **Rol requerido:** Ninguno
- **App que la consume:** Página de ventas principal (mapa/embed del evento)

### Descripción
Devuelve todos los datos que necesita el mapa interactivo embebido del evento (sede, localidades, asientos, precios, fechas). Rate limit: 60 req/min.

### Query params
| Parámetro | Ejemplo | Descripción |
|-----------|---------|-------------|
| `nocache` | `true` | Si es `true`, se responde con `Cache-Control: no-store` |

### Response (200)
Mapa completo del evento para renderizar el embed.

### Notas
- Con cache: `Cache-Control: public, max-age=30, s-maxage=60`.