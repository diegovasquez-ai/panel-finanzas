import { NextResponse } from 'next/server';
import { getUsdToClpRate } from '@/shared/lib/exchange';

export const dynamic = 'force-dynamic';

// Devuelve el tipo de cambio USD→CLP actual (para previsualizar en el formulario).
export async function GET() {
    try {
        const { rate, source, fetchedAt } = await getUsdToClpRate();
        return NextResponse.json({ rate, source, fetchedAt });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Error al obtener el tipo de cambio' },
            { status: 502 }
        );
    }
}
