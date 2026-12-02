'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Repeat, CircleAlert, Check } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui/Card';
import { formatCurrency } from '@/shared/utils/formatters';
import { safeFormat } from '@/shared/utils/date-helpers';
import { colorFor } from '@/shared/constants/category-colors';
import { useSheetsStore } from '@/features/sheets/store/sheets-store';
import type { Transaction } from '@/features/sheets/types';
import { cn } from '@/shared/utils/cn';

interface Props {
    selectedMonth?: string | null;
}

/** Un concepto fijo (el gimnasio, el Adobe) con su estado en el mes que se mira. */
interface ConceptoFijo {
    clave: string;
    nombre: string;
    categoria: string;
    /** Ultimo importe conocido: si sube el dolar o el gimnasio, manda el mas reciente. */
    importe: number;
    ultimaFecha: Date;
    monedaOriginal?: string;
    importeOriginal?: number;
    /** El movimiento de este concepto en el mes objetivo, si ya se registro. */
    enMes?: Transaction;
}

/**
 * Un gasto fijo se repite todos los meses, asi que su cifra util es el
 * compromiso MENSUAL: un solo importe por concepto.
 *
 * Sumar las filas del historico -- lo que hace la tarjeta "Fijos" de Gastos por
 * Categoria -- cuenta el gimnasio una vez por cada mes registrado y devuelve un
 * numero que no le corresponde a ningun mes real. Por eso aqui se agrupa por
 * concepto antes de sumar.
 */
export function FixedExpenses({ selectedMonth }: Props) {
    const { transactions } = useSheetsStore();

    const { conceptos, compromisoMensual, mesObjetivo, registrados, pendientes } = useMemo(() => {
        const fijos = transactions.filter((t) => t.tipo === 'Gasto' && t.recurrente);

        // Sin mes elegido se mira el mas reciente con datos: es el que esta en curso.
        const meses = fijos.map((t) => safeFormat(t.fecha, 'yyyy-MM')).filter((m) => m !== 'Fecha inválida');
        const mesObjetivo = selectedMonth || (meses.length > 0 ? meses.sort().at(-1)! : null);

        // El concepto es la descripcion ("Gimnasio"), no la categoria: bajo
        // "Uso personal" conviven el gimnasio, la barberia y el plan de mama.
        const grupos = new Map<string, Transaction[]>();
        for (const t of fijos) {
            const clave = (t.descripcionAdicional || t.categoria).trim().toLowerCase();
            grupos.set(clave, [...(grupos.get(clave) || []), t]);
        }

        const conceptos: ConceptoFijo[] = Array.from(grupos.entries())
            .map(([clave, movs]) => {
                const orden = [...movs].sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
                const ultimo = orden[0];
                return {
                    clave,
                    nombre: ultimo.descripcionAdicional || ultimo.categoria,
                    categoria: ultimo.categoria,
                    importe: ultimo.importe,
                    ultimaFecha: ultimo.fecha,
                    monedaOriginal: ultimo.monedaOriginal,
                    importeOriginal: ultimo.importeOriginal,
                    enMes: mesObjetivo
                        ? orden.find((t) => safeFormat(t.fecha, 'yyyy-MM') === mesObjetivo)
                        : undefined,
                };
            })
            .sort((a, b) => b.importe - a.importe);

        const compromisoMensual = conceptos.reduce((s, c) => s + c.importe, 0);
        const registrados = conceptos.filter((c) => c.enMes).length;
        const pendientes = conceptos.filter((c) => c.enMes && !c.enMes.estadoPago).length;

        return { conceptos, compromisoMensual, mesObjetivo, registrados, pendientes };
    }, [transactions, selectedMonth]);

    const etiquetaMes = mesObjetivo
        ? new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(
              new Date(Number(mesObjetivo.slice(0, 4)), Number(mesObjetivo.slice(5, 7)) - 1, 1)
          )
        : null;

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.35 }}>
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <CardTitle>
                            <span className="flex items-center gap-2">
                                <Repeat className="w-5 h-5 text-blue-400" />
                                Gastos Fijos
                            </span>
                        </CardTitle>
                        {etiquetaMes && (
                            <span className="text-xs text-gray-500 capitalize">{etiquetaMes}</span>
                        )}
                    </div>
                </CardHeader>

                <CardContent>
                    {conceptos.length === 0 ? (
                        <div className="py-10 text-center">
                            <Repeat className="w-8 h-8 text-gray-600 mx-auto mb-3" />
                            <p className="text-sm text-gray-400">Todavía no hay gastos fijos</p>
                            <p className="text-xs text-gray-600 mt-1">
                                Marca un gasto como recurrente al cargarlo y aparecerá aquí.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                                <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3">
                                    <p className="text-xs text-blue-200/80">Compromiso mensual</p>
                                    <p className="text-lg font-bold text-white">{formatCurrency(compromisoMensual)}</p>
                                    <p className="text-[11px] text-gray-500 mt-0.5">
                                        {conceptos.length} {conceptos.length === 1 ? 'concepto' : 'conceptos'}
                                    </p>
                                </div>
                                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                                    <p className="text-xs text-gray-400">Al año</p>
                                    <p className="text-lg font-bold text-white">{formatCurrency(compromisoMensual * 12)}</p>
                                    <p className="text-[11px] text-gray-500 mt-0.5">compromiso × 12</p>
                                </div>
                                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                                    <p className="text-xs text-gray-400">Registrados este mes</p>
                                    <p className="text-lg font-bold text-white">
                                        {registrados} <span className="text-gray-500 text-sm">de {conceptos.length}</span>
                                    </p>
                                    <p className="text-[11px] text-gray-500 mt-0.5">
                                        {pendientes > 0 ? `${pendientes} sin pagar` : 'todo al día'}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-1">
                                {conceptos.map((c, i) => {
                                    const falta = !c.enMes;
                                    const sinPagar = c.enMes && !c.enMes.estadoPago;

                                    return (
                                        <motion.div
                                            key={c.clave}
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: i * 0.04 }}
                                            className="flex items-center justify-between gap-3 py-2.5 px-2 rounded-lg hover:bg-white/[0.03] transition-colors"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <span
                                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                                    style={{ background: colorFor(c.categoria) }}
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-sm text-gray-200 truncate">{c.nombre}</p>
                                                    <p className="text-[11px] text-gray-500 truncate">
                                                        {c.categoria} · desde {safeFormat(c.ultimaFecha, 'dd/MM/yyyy')}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2.5 shrink-0">
                                                {c.monedaOriginal === 'USD' && c.importeOriginal !== undefined && (
                                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                                        USD {c.importeOriginal}
                                                    </span>
                                                )}
                                                <span
                                                    className={cn(
                                                        'text-[10px] px-1.5 py-0.5 rounded border inline-flex items-center gap-1',
                                                        falta
                                                            ? 'bg-gray-500/20 text-gray-400 border-gray-500/30'
                                                            : sinPagar
                                                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                                    )}
                                                >
                                                    {falta ? (
                                                        <>
                                                            <CircleAlert className="w-3 h-3" /> Falta cargar
                                                        </>
                                                    ) : sinPagar ? (
                                                        'Pendiente'
                                                    ) : (
                                                        <>
                                                            <Check className="w-3 h-3" /> Pagado
                                                        </>
                                                    )}
                                                </span>
                                                <span className="text-sm font-semibold text-white w-24 text-right">
                                                    {formatCurrency(c.importe)}
                                                </span>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
}
