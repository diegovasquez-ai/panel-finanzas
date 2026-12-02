import { NextRequest, NextResponse } from 'next/server';
import { query, TRANSACTIONS_TABLE } from '@/shared/lib/db';
import { getUsdToClpRate } from '@/shared/lib/exchange';

export const dynamic = 'force-dynamic';

// Fila lista para insertar (nombres de columna tal cual en la tabla).
interface TransactionRecord {
    fecha: string;
    tipo: string;
    categoria: string;
    importe: number;
    estado_pago: boolean;
    descripcion_adicional: string | null;
    recurrente: boolean;
    serie_id: string | null;
    moneda_original: string | null;
    importe_original: number | null;
    tipo_cambio: number | null;
}

const COLUMNS: (keyof TransactionRecord)[] = [
    'fecha',
    'tipo',
    'categoria',
    'importe',
    'estado_pago',
    'descripcion_adicional',
    'recurrente',
    'serie_id',
    'moneda_original',
    'importe_original',
    'tipo_cambio',
];

interface TransactionInput {
    fecha: string;
    tipo: string;
    categoria: string;
    importe: number | string;
    estadoPago?: string | boolean;
    descripcionAdicional?: string;
    recurrente?: boolean;
    moneda?: string; // 'USD' | 'CLP' (default CLP)
}

// Interpreta de forma robusta si una transacción está pagada
const isPaid = (value: string | boolean | undefined): boolean => {
    if (value === true) return true;
    if (!value) return false;
    const normalized = value.toString().toLowerCase().trim();
    return ['pagado', 'true', 'verdadero', '1', 'si', 'sí', 'yes'].includes(normalized);
};

// Normaliza la fecha a 'YYYY-MM-DD'. Acepta 'YYYY-MM-DD' o 'DD/MM/YYYY'.
const toIsoDate = (value: string): string | null => {
    if (!value) return null;
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (match) {
        const [, day, month, year] = match;
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    return null;
};

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const rows: TransactionInput[] = Array.isArray(body.rows) ? body.rows : [body];

        if (rows.length === 0) {
            return NextResponse.json({ error: 'No hay transacciones para agregar' }, { status: 400 });
        }

        // Si alguna fila viene en USD, obtenemos el tipo de cambio una sola vez.
        const anyUsd = rows.some((r) => (r.moneda || 'CLP').toUpperCase() === 'USD');
        let rate = 0;
        if (anyUsd) {
            try {
                rate = (await getUsdToClpRate()).rate;
            } catch {
                return NextResponse.json(
                    { error: 'No se pudo obtener el tipo de cambio USD→CLP. Intenta de nuevo.' },
                    { status: 502 }
                );
            }
        }

        const records: TransactionRecord[] = [];
        for (const r of rows) {
            const fecha = toIsoDate(r.fecha);
            const rawImporte = typeof r.importe === 'string' ? parseFloat(r.importe) : r.importe;

            if (!fecha || !r.tipo || !r.categoria || rawImporte === undefined || Number.isNaN(rawImporte)) {
                return NextResponse.json(
                    { error: 'Faltan campos requeridos o la fecha/importe es inválido' },
                    { status: 400 }
                );
            }
            if (r.tipo !== 'Gasto' && r.tipo !== 'Ingreso') {
                return NextResponse.json({ error: `Tipo inválido: ${r.tipo}` }, { status: 400 });
            }

            const moneda = (r.moneda || 'CLP').toUpperCase();
            let importe = rawImporte;
            let moneda_original: string | null = null;
            let importe_original: number | null = null;
            let tipo_cambio: number | null = null;

            if (moneda === 'USD') {
                importe = Math.round(rawImporte * rate); // importe SIEMPRE se guarda en CLP
                moneda_original = 'USD';
                importe_original = rawImporte;
                tipo_cambio = rate;
            }

            const esFijo = r.recurrente === true;
            records.push({
                fecha,
                tipo: r.tipo,
                categoria: r.categoria,
                importe,
                estado_pago: isPaid(r.estadoPago),
                descripcion_adicional: r.descripcionAdicional || null,
                recurrente: esFijo,
                // Un gasto fijo inicia una serie; sus ocurrencias mensuales comparten este id.
                serie_id: esFijo ? crypto.randomUUID() : null,
                moneda_original,
                importe_original,
                tipo_cambio,
            });
        }

        // Un único INSERT con todas las filas: $1..$n en el orden de COLUMNS.
        const values: unknown[] = [];
        const tuples = records.map((record, rowIndex) => {
            const placeholders = COLUMNS.map((_, colIndex) => `$${rowIndex * COLUMNS.length + colIndex + 1}`);
            values.push(...COLUMNS.map((column) => record[column]));
            return `(${placeholders.join(', ')})`;
        });

        const { rows: insertedRows } = await query<{ id: string }>(
            `insert into ${TRANSACTIONS_TABLE} (${COLUMNS.join(', ')})
             values ${tuples.join(', ')}
             returning id`,
            values
        );

        return NextResponse.json({
            success: true,
            inserted: insertedRows.length,
            ...(rate ? { tipo_cambio: rate } : {}),
        });
    } catch (error) {
        console.error('Error adding transaction:', error);
        return NextResponse.json({ error: 'Error al agregar la transacción' }, { status: 500 });
    }
}
