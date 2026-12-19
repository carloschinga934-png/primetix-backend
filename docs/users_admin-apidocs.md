# Users Admin API

Mantenimiento de usuarios administradores y roles del panel administrativo.

Todas las rutas son **privadas**: requieren `Authorization: Bearer <token>`.

## POST /api/v1/admin/users

- **Método:** POST
- **Ruta:** `/api/v1/admin/users`
- **¿Es público?:** No
- **Rol requerido:** `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Crea un nuevo usuario administrador. Si se envía `password`, se hashea con bcrypt y se guarda en `PasswordHash`.

### Payload

```json
{
  "email": "nuevo@primetix.com",
  "fullName": "Nombre Completo",
  "password": "clave123",
  "roleId": 2,
  "authProvider": "Local",
  "externalId": null,
  "isActive": true
}
```

### Response (201)

```json
{
  "user": {
    "id": "f1d0c8a2-...",
    "email": "nuevo@primetix.com",
    "name": "Nombre Completo",
    "roleId": 2,
    "roleName": "Administrador",
    "roleCode": "admin",
    "authProvider": "Local",
    "externalId": null,
    "isActive": true
  }
}
```

### Errores
- `400 INVALID_ROLE` si el rol no existe o está inactivo.
- `409 EMAIL_IN_USE` si el correo ya existe.

---

## GET /api/v1/admin/users

- **Método:** GET
- **Ruta:** `/api/v1/admin/users`
- **¿Es público?:** No
- **Rol requerido:** `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Lista usuarios administradores con paginación, búsqueda y filtros.

### Query params
| Parámetro | Ejemplo | Descripción |
|-----------|---------|-------------|
| `page` | `1` | Página (>= 1) |
| `limit` | `20` | Tamaño de página (1 a 100) |
| `sort` | `-createdAt` | Orden; campos: `createdAt`, `updatedAt`, `email`, `fullName`, `roleName`, `lastLoginAt` |
| `filter[search]` | `admin` | Filtra por email o nombre parcial |
| `filter[isActive]` | `true` | Filtra por estado activo |

### Response (200)

```json
{
  "data": [
    {
      "id": "470F63A6-...",
      "email": "test.admin@primetix.dev",
      "name": "Admin de Prueba",
      "roleId": 2,
      "roleCode": "admin",
      "roleName": "Administrador",
      "authProvider": "Local",
      "externalId": null,
      "isActive": true,
      "lastLoginAt": "2026-08-09T10:00:00.000Z",
      "createdAt": "2026-08-09T10:00:00.000Z",
      "updatedAt": "2026-08-09T10:00:00.000Z"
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

## GET /api/v1/admin/users/roles

- **Método:** GET
- **Ruta:** `/api/v1/admin/users/roles`
- **¿Es público?:** No
- **Rol requerido:** `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Lista los roles activos para llenar combos al crear/editar usuarios.

### Response (200)

```json
{
  "data": [
    {
      "id": 1,
      "code": "super_admin",
      "name": "Super Administrador",
      "description": "Acceso total, puede gestionar roles y otros admins",
      "isActive": true
    }
  ]
}
```

---

## GET /api/v1/admin/users/:id

- **Método:** GET
- **Ruta:** `/api/v1/admin/users/:id`
- **¿Es público?:** No
- **Rol requerido:** `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Devuelve un usuario por su UUID.

### Response (200)

```json
{
  "user": {
    "id": "470F63A6-...",
    "email": "test.admin@primetix.dev",
    "name": "Admin de Prueba",
    "roleId": 2,
    "roleCode": "admin",
    "roleName": "Administrador",
    "authProvider": "Local",
    "externalId": null,
    "isActive": true,
    "lastLoginAt": "2026-08-09T10:00:00.000Z",
    "createdAt": "2026-08-09T10:00:00.000Z",
    "updatedAt": "2026-08-09T10:00:00.000Z"
  }
}
```

### Errores
- `404 NOT_FOUND` si el usuario no existe.

---

## PUT /api/v1/admin/users/:id

- **Método:** PUT
- **Ruta:** `/api/v1/admin/users/:id`
- **¿Es público?:** No
- **Rol requerido:** `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Actualiza los datos de un usuario. Solo actualiza los campos enviados.

### Payload

```json
{
  "fullName": "Nuevo Nombre",
  "roleId": 1,
  "isActive": true
}
```

### Response (200)
Igual que `GET /api/v1/admin/users/:id`.

### Errores
- `400 INVALID_ROLE`, `409 EMAIL_IN_USE`, `404 NOT_FOUND`.

---

## PATCH /api/v1/admin/users/:id/status

- **Método:** PATCH
- **Ruta:** `/api/v1/admin/users/:id/status`
- **¿Es público?:** No
- **Rol requerido:** `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Activa o desactiva un usuario.

### Payload

```json
{
  "isActive": false
}
```

### Response (200)
Igual que `GET /api/v1/admin/users/:id`.

---

## PATCH /api/v1/admin/users/:id/password

- **Método:** PATCH
- **Ruta:** `/api/v1/admin/users/:id/password`
- **¿Es público?:** No
- **Rol requerido:** `admin`, `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Cambia la contraseña de un usuario. Se hashea con bcrypt antes de guardarse.

### Payload

```json
{
  "password": "nuevaClave456"
}
```

### Response (200)
Igual que `GET /api/v1/admin/users/:id`.

---

## DELETE /api/v1/admin/users/:id

- **Método:** DELETE
- **Ruta:** `/api/v1/admin/users/:id`
- **¿Es público?:** No
- **Rol requerido:** solo `super_admin`
- **App que la consume:** Dashboard administrativo

### Descripción
Eliminación lógica (soft delete): marca `IsDeleted = 1` e `IsActive = 0`. No se puede eliminar a uno mismo (`400 SELF_DELETE`).

### Response (204)
Sin cuerpo.

### Errores
- `404 NOT_FOUND`, `400 SELF_DELETE`.