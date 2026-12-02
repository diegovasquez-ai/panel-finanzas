'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Repeat, Layers } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui/Card';
import { formatCurrency } from '@/shared/utils/formatters';
import { useSheetsStore } from '@/features/sheets/store/sheets-store';
import { filterByMonth } from '@/shared/utils/date-helpers';
import { colorFor } from '@/shared/constants/category-colors';
import { cn } from '@/shared/utils/cn';

type Filter = 'todos' | 'fijos' | 'variables';

interface Props {
    selectedMonth?: string | null;
}

export function ExpensesByCategory({ selectedMonth }: Props) {
    const { transactions } = useSheetsStore();
    const [filter, setFilter] = useState<Filter>('todos');

    const { rows, totalFijos, totalVariables } = useMemo(() => {
        const gastos = filterByMonth(transactions, selectedMonth).filter((t) => t.tipo === 'Gasto');
        const totalFijos = gastos.filter((t) => t.recurrente).reduce((s, t) => s + t.importe, 0);
        const totalVariables = gastos.filter((t) => !t.recurrente).reduce((s, t) => s + t.importe, 0);

        const scoped =
            filter === 'fijos'
                ? gastos.filter((t) => t.recurrente)
                : filter === 'variables'
                ? gastos.filter((t) => !t.recurrente)
                : gastos;

        const map = new Map<string, { total: number; count: number; fijo: boolean }>();
        for (const t of scoped) {
            const cur = map.get(t.categoria) || { total: 0, count: 0, fijo: false };
            cur.total += t.importe;
            cur.count += 1;
            cur.fijo = cur.fijo || !!t.recurrente;
            map.set(t.categoria, cur);
        }
        const total = scoped.reduce((s, t) => s + t.importe, 0);
        const rows = Array.from(map.entries())
            .map(([categoria, v]) => ({ categoria, ...v, pct: total > 0 ? (v.total / total) * 100 : 0 }))
            .sort((a, b) => b.total - a.total);

        return { rows, totalFijos, totalVariables };
    }, [transactions, selectedMonth, filter]);

    const tabs: { key: Filter; label: string }[] = [
        { key: 'todos', label: 'Todos' },
        { key: 'fijos', label: 'Fijos' },
        { key: 'variables', label: 'Variables' },
    ];

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <CardTitle>
                            <span className="flex items-center gap-2">
                                <Layers className="w-5 h-5 text-blue-400" />
                                Gastos por Categoría
                            </span>
                        </CardTitle>
                        <div className="flex gap-1 rounded-lg border border-white/10 bg-white/5 p-1">
                            {tabs.map((t) => (
                                <button
                                    key={t.key}
                                    onClick={() => setFilter(t.key)}
                                    className={cn(
                                        'px-3 py-1 rounded-md text-sm transition-colors',
                                        filter === t.key ? 'bg-blue-500 text-white' : 'text-gray-400 hover:text-white'
                                    )}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </CardHeader>

                <CardContent>
                    {/* Resumen fijos vs variables */}
                    <div className="grid grid-cols-3 gap-3 mb-6">
                        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                            <p className="text-xs text-gray-400">Total gastos</p>
                            <p className="text-lg font-bold text-white">{formatCurrency(totalFijos + totalVariables)}</p>
                        </div>
                        <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3">
                            <p className="text-xs text-blue-200/80 flex items-center gap-1">
                                <Repeat className="w-3 h-3" /> Fijos
                            </p>
                            <p className="text-lg font-bold text-white">{formatCurrency(totalFijos)}</p>
                        </div>
                        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                            <p className="text-xs text-amber-200/80">Variables</p>
                            <p className="text-lg font-bold text-white">{formatCurrency(totalVariables)}</p>
                        </div>
                    </div>

                    {/* Lista ordenada por monto */}
                    {rows.length === 0 ? (
                        <p className="text-sm text-gray-500 py-8 text-center">No hay gastos para mostrar</p>
                    ) : (
                        <div className="space-y-4">
                            {rows.map((r, i) => (
                                <motion.div
                                    key={r.categoria}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.04 }}
                                >
                                    <div className="flex items-center justify-between mb-1.5">
                                        <div className="flex items-center gap-2">
                                            <span
                                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                                style={{ background: colorFor(r.categoria) }}
                                            />
                                            <span className="text-sm text-gray-200">{r.categoria}</span>
                                            {filter === 'todos' && r.fijo && (
                                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                                    Fijo
                                                </span>
                                            )}
                                            <span className="text-xs text-gray-500">· {r.count}</span>
                                        </div>
                                        <div className="text-right whitespace-nowrap">
                                            <span className="text-sm font-semibold text-white">{formatCurrency(r.total)}</span>
                                            <span className="text-xs text-gray-500 ml-2">{r.pct.toFixed(0)}%</span>
                                        </div>
                                    </div>
                                    <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                                        <motion.div
                                            className="h-full rounded-full"
                                            style={{ background: colorFor(r.categoria) }}
                                            initial={{ width: 0 }}
                                            animate={{ width: `${r.pct}%` }}
                                            transition={{ duration: 0.6, delay: i * 0.04 }}
                                        />
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
}
