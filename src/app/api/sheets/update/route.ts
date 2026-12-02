import { NextRequest, NextResponse } from 'next/server';
import { query, TRANSACTIONS_TABLE } from '@/shared/lib/db';

export const dynamic = 'force-dynamic';

// Actualiza el estado de pago de una transacción (confirmar/desmarcar pago).
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { id, estadoPago } = body;

        if (typeof id !== 'string' || id.length === 0) {
            return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
        }
        if (typeof estadoPago !== 'boolean') {
            return NextResponse.json({ error: 'estadoPago debe ser booleano' }, { status: 400 });
        }

        await query(`update ${TRANSACTIONS_TABLE} set estado_pago = $2 where id = $1`, [id, estadoPago]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error updating transaction:', error);
        return NextResponse.json({ error: 'Error al actualizar la transacción' }, { status: 500 });
    }
}
