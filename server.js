import dotenv from 'dotenv';

/**
 * =========================================================
 * ENVIRONMENT VARIABLES
 * =========================================================
 *
 * IMPORTANTE:
 * Cargamos el archivo .env ANTES de importar app.js,
 * servicios, base de datos, Auth0, Recurrente, etc.
 *
 * Esto evita que módulos como Auth0.service.js
 * lean process.env antes de que dotenv haya sido cargado.
 */
dotenv.config();

/**
 * =========================================================
 * DYNAMIC IMPORTS
 * =========================================================
 *
 * Se importan después de dotenv.config().
 */
const { default: http } =
  await import('http');

const { default: app } =
  await import('./app.js');

const {
  connectDB,
  closeDB,
} = await import(
  './src/config/db.js'
);

const {
  initializeSocket,
  closeSocket,
} = await import(
  './src/socket/socket.js'
);

/**
 * =========================================================
 * SERVER CONFIG
 * =========================================================
 */
const PORT =
  process.env.PORT ||
  3000;

let server = null;

let shuttingDown =
  false;

/**
 * =========================================================
 * START SERVER
 * =========================================================
 *
 * Inicia:
 * - SQL Server
 * - Servidor HTTP
 * - Socket.IO
 */
async function startServer() {
  try {
    /**
     * Conectar primero a SQL Server.
     */
    await connectDB();

    /**
     * Express ya no ejecuta app.listen().
     *
     * Creamos explícitamente el servidor HTTP
     * para compartirlo con Socket.IO.
     */
    server =
      http.createServer(
        app
      );

    /**
     * Inicializar Socket.IO.
     */
    initializeSocket(
      server
    );

    /**
     * Levantar servidor.
     */
    server.listen(
      PORT,
      () => {
        console.log(
          `🚀 Servidor corriendo en http://localhost:${PORT}`
        );

        console.log(
          `🔌 Socket.IO disponible en http://localhost:${PORT}`
        );
      }
    );
  } catch (error) {
    console.error(
      '❌ Error al iniciar servidor:',
      error
    );

    process.exit(1);
  }
}

/**
 * =========================================================
 * GRACEFUL SHUTDOWN
 * =========================================================
 *
 * Cierra correctamente:
 * - Socket.IO
 * - HTTP Server
 * - SQL Server pool
 */
async function shutdown(
  signal
) {
  if (shuttingDown) {
    return;
  }

  shuttingDown =
    true;

  console.log(
    `\n🛑 ${signal} recibido. Cerrando servidor...`
  );

  try {
    /**
     * Primero cerramos Socket.IO.
     */
    try {
      await closeSocket();
    } catch (socketError) {
      console.warn(
        '⚠️ Socket.IO ya estaba cerrado o no pudo cerrarse:',
        socketError?.message
      );
    }

    /**
     * Después cerramos HTTP,
     * pero únicamente si realmente está escuchando.
     */
    if (
      server &&
      server.listening
    ) {
      await new Promise(
        (
          resolve,
          reject
        ) => {
          server.close(
            (error) => {
              /**
               * ERR_SERVER_NOT_RUNNING puede ocurrir
               * si nodemon ya cerró el servidor.
               */
              if (
                error &&
                error.code !==
                  'ERR_SERVER_NOT_RUNNING'
              ) {
                reject(
                  error
                );

                return;
              }

              resolve();
            }
          );
        }
      );

      console.log(
        '✅ Servidor HTTP cerrado'
      );
    } else {
      console.log(
        'ℹ️ Servidor HTTP ya estaba detenido'
      );
    }

    /**
     * Finalmente cerrar SQL Server.
     */
    console.log(
      '⏳ Cerrando pool de SQL Server...'
    );

    try {
      await closeDB();

      console.log(
        '✅ Pool de SQL Server cerrado'
      );
    } catch (dbError) {
      console.warn(
        '⚠️ El pool SQL ya estaba cerrado o no pudo cerrarse:',
        dbError?.message
      );
    }

    console.log(
      '✅ Cierre completo'
    );

    process.exit(0);
  } catch (error) {
    console.error(
      '❌ Error durante el cierre:',
      error
    );

    process.exit(1);
  }
}

/**
 * =========================================================
 * PROCESS SIGNALS
 * =========================================================
 */

/**
 * Ctrl + C.
 */
process.on(
  'SIGINT',
  () => {
    shutdown(
      'SIGINT'
    );
  }
);

/**
 * Terminación normal.
 */
process.on(
  'SIGTERM',
  () => {
    shutdown(
      'SIGTERM'
    );
  }
);

/**
 * =========================================================
 * NODEMON RESTART
 * =========================================================
 *
 * SIGUSR2 es utilizado normalmente por nodemon
 * cuando detecta cambios.
 */
process.once(
  'SIGUSR2',
  async () => {
    console.log(
      '\n🟡 SIGUSR2 recibido. Preparando reinicio...'
    );

    try {
      /**
       * Cerrar Socket.IO.
       */
      try {
        await closeSocket();
      } catch (socketError) {
        console.warn(
          '⚠️ Socket.IO ya estaba cerrado:',
          socketError?.message
        );
      }

      /**
       * Cerrar servidor HTTP
       * solamente si está escuchando.
       */
      if (
        server &&
        server.listening
      ) {
        await new Promise(
          (
            resolve
          ) => {
            server.close(
              () => {
                resolve();
              }
            );
          }
        );

        console.log(
          '✅ Servidor HTTP cerrado'
        );
      }

      /**
       * Cerrar SQL Server.
       */
      try {
        await closeDB();

        console.log(
          '✅ Pool SQL cerrado'
        );
      } catch (dbError) {
        console.warn(
          '⚠️ Pool SQL ya estaba cerrado:',
          dbError?.message
        );
      }

      console.log(
        '✅ Recursos cerrados antes del reinicio'
      );
    } catch (error) {
      console.error(
        '❌ Error cerrando recursos:',
        error
      );
    } finally {
      /**
       * Permitir que nodemon realice el reinicio.
       */
      process.kill(
        process.pid,
        'SIGUSR2'
      );
    }
  }
);

/**
 * =========================================================
 * UNHANDLED ERRORS
 * =========================================================
 */

process.on(
  'unhandledRejection',
  (reason) => {
    console.error(
      '❌ Unhandled Promise Rejection:',
      reason
    );
  }
);

process.on(
  'uncaughtException',
  (error) => {
    console.error(
      '❌ Uncaught Exception:',
      error
    );
  }
);

/**
 * =========================================================
 * BOOTSTRAP
 * =========================================================
 */
startServer();