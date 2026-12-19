import sql from 'mssql';

/**
 * SQL Server configuration.
 *
 * It is generated at runtime because environment variables
 * are loaded before connectDB() is executed.
 */
function getSqlConfig() {
  return {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    server: process.env.DB_SERVER,
    port: parseInt(
      process.env.DB_PORT || '1433',
      10
    ),

    options: {
      encrypt:
        process.env.DB_ENCRYPT !== 'false',

      trustServerCertificate: true,
    },

    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000,
    },

    connectionTimeout: 15000,
    requestTimeout: 30000,
  };
}

let pool = null;
let poolPromise = null;

/**
 * Returns the shared SQL Server connection pool.
 *
 * The pool is created only once and reused by
 * controllers/services/repositories.
 */
export async function connectDB() {
  if (pool?.connected) {
    return pool;
  }

  if (poolPromise) {
    return poolPromise;
  }

  poolPromise = (async () => {
    try {
      const newPool =
        new sql.ConnectionPool(
          getSqlConfig()
        );

      await newPool.connect();

      pool = newPool;

      console.log(
        '✅ Conectado a SQL Server'
      );

      return pool;
    } catch (error) {
      pool = null;

      console.error(
        '❌ Error conectando a SQL Server:',
        error
      );

      throw error;
    } finally {
      poolPromise = null;
    }
  })();

  return poolPromise;
}

/**
 * Closes the shared SQL Server pool.
 *
 * This should only be used when the application
 * is shutting down.
 */
export async function closeDB() {
  if (!pool) {
    return;
  }

  try {
    await pool.close();

    console.log(
      '✅ Pool de SQL Server cerrado'
    );
  } finally {
    pool = null;
    poolPromise = null;
  }
}

/**
 * Drops the shared pool so the next connectDB()
 * call creates a fresh one.
 *
 * Used as a recovery when a transaction could not
 * be rolled back: closing the connections makes
 * SQL Server roll back any open transaction and
 * release its locks.
 */
export async function resetDBPool() {
  if (!pool) {
    return;
  }

  try {
    await pool.close();
  } catch {
    // Best-effort close.
  }

  pool = null;
  poolPromise = null;

  console.log(
    '♻️ Pool de SQL Server reiniciado'
  );
}

export { sql };