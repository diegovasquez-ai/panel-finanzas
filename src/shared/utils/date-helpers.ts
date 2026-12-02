import { format as dateFnsFormat, isValid } from 'date-fns';

/**
 * Verifica si una fecha es válida
 */
export function isValidDate(date: any): date is Date {
    if (!date) return false;
    if (!(date instanceof Date)) return false;
    return isValid(date);
}

/**
 * Formatea una fecha de manera segura, retornando un valor por defecto si la fecha es inválida
 */
export function safeFormat(
    date: Date | undefined | null,
    formatStr: string,
    options?: any
): string {
    if (!date || !isValidDate(date)) {
        return 'Fecha inválida';
    }

    try {
        return dateFnsFormat(date, formatStr, options);
    } catch (error) {
        console.error('Error formatting date:', error);
        return 'Fecha inválida';
    }
}

/**
 * Filtra transacciones por mes de manera segura
 */
export function filterByMonth<T extends { fecha: Date }>(
    items: T[],
    selectedMonth: string | null | undefined
): T[] {
    if (!selectedMonth) return items;

    return items.filter(item => {
        if (!isValidDate(item.fecha)) return false;

        try {
            return dateFnsFormat(item.fecha, 'yyyy-MM') === selectedMonth;
        } catch {
            return false;
        }
    });
}
