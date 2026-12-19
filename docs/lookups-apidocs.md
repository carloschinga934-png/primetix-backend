# Lookups API

Datos de referencia públicos (catálogos livianos).

## GET /api/v1/lookups/:type

- **Método:** GET
- **Ruta:** `/api/v1/lookups/:type`
- **¿Es público?:** Sí
- **Rol requerido:** Ninguno
- **App que la consume:** Página de ventas principal y Dashboard administrativo

### Descripción
Devuelve una lista de datos de referencia según el tipo solicitado (ej. monedas, categorías, status de eventos, etc.).

### Path param
| Parámetro | Ejemplo | Descripción |
|-----------|---------|-------------|
| `type` | `currencies` | Tipo de lookup (validado por `validateLookupType`) |

### Response (200)

```json
{
  "data": [
    {
      "id": 1,
      "code": "GTQ",
      "name": "Quetzal",
      "symbol": "Q"
    }
  ]
}
```

### Notas
- Solo permite tipos de lookup previamente validados.