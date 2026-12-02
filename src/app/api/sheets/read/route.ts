import { NextResponse } from 'next/server';
import { query, TRANSACTIONS_TABLE } from '@/shared/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        // Genera las ocurrencias faltantes de los gastos fijos (recurrentes) hasta el
        // mes actual. Es idempotente; si no hay nada que generar, no hace cambios.
        try {
            await query('select public.materialize_recurring()');
        } catch (rpcError) {
            console.error(
                'materialize_recurring falló (se continúa con la lectura):',
                rpcError instanceof Error ? rpcError.message : rpcError
            );
        }

        const { rows } = await query(
            `select id, fecha, tipo, categoria, importe, estado_pago,
                    descripcion_adicional, recurrente, moneda_original, importe_original
               from ${TRANSACTIONS_TABLE}
              order by fecha desc`
        );

        return NextResponse.json({ transactions: rows });
    } catch (error) {
        console.error('Error reading transactions:', error);
        return NextResponse.json(
            { error: `Error al leer: ${error instanceof Error ? error.message : 'Error desconocido'}` },
            { status: 500 }
        );
    }
}
