# Primetix Backend — Plantilla oficial de API

Plantilla base para las APIs REST de Primetix (Node.js + Express 5 + SQL Server).
Úsala como punto de partida para cualquier proyecto backend nuevo de Primetix.

## Stack

- **Runtime:** Node.js (ESM — `"type": "module"` en `package.json`)
- **Framework:** Express 5
- **Base de datos:** SQL Server (vía `mssql`)
- **Auth:** JWT (`jsonwebtoken`)
- **Validación:** Joi
- **Seguridad:** helmet, cors, express-rate-limit, express-mongo-sanitize, xss-clean

## Estructura de carpetas

```
src/
  config/         # Conexión a BD, JWT y cualquier config de infraestructura
  controllers/    # Reciben el request y llaman al service. Sin lógica de negocio.
  services/       # Lógica de negocio y queries a la BD.
  routes/         # Definen endpoints + middlewares (auth, roles, validación).
  middlewares/    # auth, roles, rate limit, validación de origen/schema, errores.
  validations/    # Schemas de Joi.
  utils/          # AppError, catchAsync y helpers generales.
app.js            # Arma la app de Express, monta rutas y el error handler.
server.js         # Conecta la BD y levanta el servidor HTTP.
```

Cada módulo de negocio (ej. `Ejemplo1`) vive repetido dentro de `controllers/`,
`services/` y `routes/` con el mismo nombre de carpeta, así es fácil ubicar
todo lo relacionado a una entidad.

## Cómo crear un módulo nuevo

Copia la carpeta `Ejemplo1` en `controllers/`, `services/` y `routes/`,
renómbrala a tu entidad, y sigue este patrón:

1. **`validations/MiModulo.validation.js`** — define el schema de Joi para el body.
2. **`services/MiModulo/MiModulo.service.js`** — la query/lógica de negocio.
   Usa `connectDB()` de `src/config/db.js` (no `sql.connect` suelto), y lanza
   `AppError` para errores esperados (`new AppError('mensaje', 400)`).
3. **`controllers/MiModulo/MiModulo.controller.js`** — envuelve el service con
   `catchAsync`, sin try/catch manual.
4. **`routes/MiModulo/MiModulo.routes.js`** — define los endpoints con los
   middlewares que correspondan (`validateOrigin`, `apiLimiter`, `auth`,
   `allowRoles`, `validateSchema`).
5. Monta el router nuevo en `app.js`: `app.use('/mi-modulo', jsonParser, urlEncodedParser, miModuloRoutes)`.

## Manejo de errores

No uses `res.status(401).json(...)` a mano en cada controller. En su lugar:

- El **service** lanza `throw new AppError('mensaje', codigoHttp)` cuando algo
  falla por una razón esperada (datos faltantes → 400, sin permiso → 403, no
  encontrado → 404, etc.).
- El **controller** usa `catchAsync(async (req, res) => { ... })` — cualquier
  error que se lance cae automáticamente en el `errorHandler` centralizado
  (`src/middlewares/errorHandler.js`), que responde con el status y mensaje
  correctos, o un 500 genérico si es un error no controlado (y lo loguea en
  servidor sin exponer detalles internos al cliente).

## Variables de entorno

Copia `.env.example` a `.env` y completa los valores reales. **Nunca subas
`.env` al repo** (ya está en `.gitignore`).

## Correr en local

```bash
npm install
npm run dev
```

Necesitas red hacia el SQL Server configurado en `DB_SERVER` para que el
servidor levante — si no conecta, revisa credenciales, VPN/red, y si tu
instancia requiere `DB_ENCRYPT=true` (RDS/Azure normalmente sí).

## Pendientes conocidos de este repo (no resueltos en esta plantilla)

- Definir si habrá un repo/estructura separado para **workers** (procesos en
  segundo plano: cron jobs, colas, envío de correos, etc.), distinto del de
  la API.
"# primetix-backend" 
