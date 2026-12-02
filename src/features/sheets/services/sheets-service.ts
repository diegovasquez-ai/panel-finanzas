import { Transaction, TransactionType } from '../types';

// Fila tal como la devuelve la API (/api/sheets/read), reflejo de la tabla de Supabase.
interface TransactionRow {
    id: string;
    fecha: string; // 'YYYY-MM-DD'
    tipo: string;
    categoria: string;
    importe: number | string;
    estado_pago: boolean;
    descripcion_adicional: string | null;
    recurrente?: boolean;
    moneda_original?: string | null;
    importe_original?: number | string | null;
}

export class SheetsService {
    /**
     * Obtiene las transacciones desde Supabase (a través del proxy API).
     */
    async fetchTransactions(): Promise<Transaction[]> {
        try {
            const response = await fetch('/api/sheets/read', {
                method: 'GET',
                headers: { Accept: 'application/json' },
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Error al obtener datos: ${response.statusText}`);
            }

            const data = await response.json();
            return this.transformData(data.transactions || []);
        } catch (error) {
            console.error('Error fetching transactions:', error);
            throw error;
        }
    }

    /**
     * Transforma las filas de Supabase a objetos Transaction.
     */
    private transformData(rows: TransactionRow[]): Transaction[] {
        return rows
            .map((row) => ({
                id: row.id,
                fecha: this.parseDate(row.fecha),
                tipo: row.tipo as TransactionType,
                categoria: row.categoria,
                importe: this.parseNumber(row.importe),
                estadoPago: Boolean(row.estado_pago),
                descripcionAdicional: row.descripcion_adicional || undefined,
                recurrente: Boolean(row.recurrente),
                monedaOriginal: row.moneda_original || undefined,
                importeOriginal:
                    row.importe_original !== null && row.importe_original !== undefined
                        ? this.parseNumber(row.importe_original)
                        : undefined,
            }))
            .filter((transaction) => !Number.isNaN(transaction.importe));
    }

    /**
     * Elimina una transacción de Supabase por su id (UUID).
     */
    async deleteTransaction(id: string): Promise<void> {
        const response = await fetch('/api/sheets/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || 'Error al eliminar la transacción');
        }
    }

    /**
     * Actualiza el estado de pago de una transacción por su id (UUID).
     */
    async setEstadoPago(id: string, estadoPago: boolean): Promise<void> {
        const response = await fetch('/api/sheets/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, estadoPago }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || 'Error al actualizar el estado de pago');
        }
    }

    /**
     * Parsea una fecha 'YYYY-MM-DD' como fecha local (evita el desfase de zona horaria
     * que produce new Date('YYYY-MM-DD'), que la interpreta como UTC).
     */
    private parseDate(dateStr: string): Date {
        if (dateStr) {
            const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (match) {
                const [, year, month, day] = match;
                return new Date(Number(year), Number(month) - 1, Number(day));
            }
        }
        const fallback = new Date(dateStr);
        return Number.isNaN(fallback.getTime()) ? new Date() : fallback;
    }

    /**
     * Parsea un número desde number o string.
     */
    private parseNumber(value: number | string): number {
        if (typeof value === 'number') return value;
        if (!value) return 0;
        return parseFloat(value) || 0;
    }
}

// Singleton instance
export const sheetsService = new SheetsService();
