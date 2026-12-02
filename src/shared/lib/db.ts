import { Pool, QueryResult, QueryResultRow, types } from 'pg';

/**
 * Acceso a Postgres para uso EXCLUSIVO en el servidor (rutas API).
 *
 * Reemplaza al cliente de Supabase: la app solo hacía CRUD sobre una tabla,
 * así que basta una conexión directa a Postgres (sin Kong, PostgREST, etc.).
 * NUNCA debe importarse en componentes con 'use client'.
 */

// El contrato de la API se definió cuando los datos venían por PostgREST, que
// serializa `date` como 'YYYY-MM-DD' y `numeric` como número. El driver pg hace
// lo contrario por defecto: `date` -> Date en medianoche LOCAL (desplaza el día
// si el server no corre en UTC) y `numeric` -> string. Lo alineamos aquí.
types.setTypeParser(types.builtins.DATE, (value) => value);
types.setTypeParser(types.builtins.NUMERIC, (value) => parseFloat(value));

let cachedPool: Pool | null = null;

export function getPool(): Pool {
    if (cachedPool) return cachedPool;

    // Se resuelve en runtime (no en build) para que el contenedor pueda arrancar
    // aunque falte, y fallar con un mensaje claro solo al usarse.
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
        throw new Error('La base de datos no está configurada: falta DATABASE_URL');
    }

    cachedPool = new Pool({
        connectionString,
        max: 5,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 10_000,
    });

    // Sin este handler, un corte de red en una conexión ociosa tumba el proceso.
    cachedPool.on('error', (error) => {
        console.error('Error inesperado en el pool de Postgres:', error.message);
    });

    return cachedPool;
}

export function query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
): Promise<QueryResult<T>> {
    return getPool().query<T>(text, params);
}

/** Nombre de la tabla de transacciones. */
export const TRANSACTIONS_TABLE = 'public.transactions';
