# Auth API

Módulo de autenticación del panel administrativo.

## POST /api/v1/auth/login

- **Método:** POST
- **Ruta:** `/api/v1/auth/login`
- **¿Es público?:** Sí
- **Rol requerido:** Ninguno
- **App que la consume:** Dashboard administrativo

### Descripción
Autentica a un administrador por correo y contraseña. Devuelve un JWT que debe enviarse como `Authorization: Bearer <token>` en los endpoints privados.

### Payload

```json
{
  "usuario": "admin@primetix.com",
  "password": "clave123"
}
```

### Response (200)

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "470F63A6-0561-4478-92D5-152651191438",
    "name": "Admin de Prueba",
    "email": "test.admin@primetix.dev",
    "role": "admin"
  }
}
```

### Notas
- `role` corresponde al campo `Code` de la tabla `Roles` (`admin`, `super_admin`).
- El rol viaja dentro del JWT y es lo que validan los endpoints protegidos.
- Errores: `401 UNAUTHORIZED` si las credenciales son inválidas.