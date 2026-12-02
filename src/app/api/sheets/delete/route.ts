import { NextRequest, NextResponse } from 'next/server';
import { query, TRANSACTIONS_TABLE } from '@/shared/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { id } = body;

        if (typeof id !== 'string' || id.length === 0) {
            return NextResponse.json(
                { error: 'ID inválido' },
                { status: 400 }
            );
        }

        await query(`delete from ${TRANSACTIONS_TABLE} where id = $1`, [id]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting transaction:', error);
        return NextResponse.json(
            { error: 'Error al eliminar la transacción' },
            { status: 500 }
        );
    }
}
