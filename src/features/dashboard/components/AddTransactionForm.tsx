'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Loader2, Repeat } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui/Card';
import { cn } from '@/shared/utils/cn';
import { formatCurrency } from '@/shared/utils/formatters';
import { TransactionType, Category } from '@/features/sheets/types';

interface AddTransactionFormProps {
    onSuccess?: () => void;
}

const initialForm = () => ({
    fecha: new Date().toISOString().split('T')[0],
    tipo: 'Gasto' as TransactionType,
    categoria: '',
    importe: '',
    moneda: 'CLP' as 'CLP' | 'USD',
    estadoPago: false,
    descripcionAdicional: '',
    recurrente: false,
});

export function AddTransactionForm({ onSuccess }: AddTransactionFormProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const [formData, setFormData] = useState(initialForm());

    // Tipo de cambio USD→CLP (se carga al elegir USD, para previsualizar)
    const [rate, setRate] = useState<number | null>(null);
    const [rateLoading, setRateLoading] = useState(false);

    const categorias: Category[] = [
        'Agentes de IA',
        'Publicidad',
        'Software',
        'Comida',
        'Uso personal',
        'Mantenimiento',
        'Tarjeta de crédito',
        'Regalos',
        'Hobbie',
        'Mentoria',
    ];

    useEffect(() => {
        if (formData.moneda === 'USD' && rate === null && !rateLoading) {
            setRateLoading(true);
            fetch('/api/rate')
                .then((r) => r.json())
                .then((d) => {
                    if (d?.rate) setRate(d.rate);
                })
                .catch(() => {})
                .finally(() => setRateLoading(false));
        }
    }, [formData.moneda, rate, rateLoading]);

    const importeNum = parseFloat(formData.importe);
    const previewCLP =
        formData.moneda === 'USD' && rate && !Number.isNaN(importeNum)
            ? Math.round(importeNum * rate)
            : null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            const response = await fetch('/api/sheets/append', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fecha: formData.fecha, // ya viene en formato YYYY-MM-DD del input date
                    tipo: formData.tipo,
                    categoria: formData.categoria,
                    importe: parseFloat(formData.importe),
                    moneda: formData.moneda,
                    estadoPago: formData.estadoPago ? 'Pagado' : 'Pendiente',
                    descripcionAdicional: formData.descripcionAdicional,
                    recurrente: formData.recurrente,
                }),
            });

            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(data.error || 'Error al agregar la transacción');
            }

            setSuccess(true);
            setTimeout(() => {
                setIsOpen(false);
                setSuccess(false);
                setFormData(initialForm());
                onSuccess?.();
            }, 1500);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error desconocido');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            {/* Botón flotante */}
            <motion.button
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsOpen(true)}
                className={cn(
                    'fixed bottom-8 right-8 z-50',
                    'w-16 h-16 rounded-full',
                    'bg-gradient-to-r from-blue-500 to-purple-500',
                    'shadow-2xl shadow-blue-500/50',
                    'flex items-center justify-center',
                    'text-white font-bold',
                    'hover:shadow-blue-500/70 transition-shadow'
                )}
                title="Agregar transacción"
            >
                <Plus className="w-8 h-8" />
            </motion.button>

            {/* Modal */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsOpen(false)}
                            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
                        />

                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                className="w-full max-w-md"
                            >
                                <Card>
                                    <CardHeader>
                                        <div className="flex items-center justify-between">
                                            <CardTitle>Nueva Transacción</CardTitle>
                                            <button
                                                onClick={() => setIsOpen(false)}
                                                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                                            >
                                                <X className="w-5 h-5 text-gray-400" />
                                            </button>
                                        </div>
                                    </CardHeader>

                                    <CardContent>
                                        {success ? (
                                            <motion.div
                                                initial={{ scale: 0.8, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                className="text-center py-8"
                                            >
                                                <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                                                    <svg
                                                        className="w-8 h-8 text-emerald-400"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        stroke="currentColor"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d="M5 13l4 4L19 7"
                                                        />
                                                    </svg>
                                                </div>
                                                <p className="text-white font-semibold mb-2">¡Transacción agregada!</p>
                                                <p className="text-gray-400 text-sm">
                                                    {formData.recurrente
                                                        ? 'Es un gasto fijo: se repetirá solo cada mes'
                                                        : 'Los datos se actualizarán en breve'}
                                                </p>
                                            </motion.div>
                                        ) : (
                                            <form onSubmit={handleSubmit} className="space-y-4">
                                                {/* Tipo */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">Tipo</label>
                                                    <div className="flex gap-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => setFormData({ ...formData, tipo: 'Ingreso' })}
                                                            className={cn(
                                                                'flex-1 py-2 px-4 rounded-lg border transition-all',
                                                                formData.tipo === 'Ingreso'
                                                                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                                                                    : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                                                            )}
                                                        >
                                                            Ingreso
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setFormData({ ...formData, tipo: 'Gasto' })}
                                                            className={cn(
                                                                'flex-1 py-2 px-4 rounded-lg border transition-all',
                                                                formData.tipo === 'Gasto'
                                                                    ? 'bg-red-500/20 border-red-500/50 text-red-400'
                                                                    : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                                                            )}
                                                        >
                                                            Gasto
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Fecha */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">Fecha</label>
                                                    <input
                                                        type="date"
                                                        value={formData.fecha}
                                                        onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                                                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                                        required
                                                    />
                                                </div>

                                                {/* Categoría */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">Categoría</label>
                                                    <select
                                                        value={formData.categoria}
                                                        onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                                                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                                        required
                                                    >
                                                        <option value="">Seleccionar...</option>
                                                        {categorias.map((cat) => (
                                                            <option key={cat} value={cat}>
                                                                {cat}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>

                                                {/* Importe + Moneda */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">Importe</label>
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="number"
                                                            value={formData.importe}
                                                            onChange={(e) => setFormData({ ...formData, importe: e.target.value })}
                                                            placeholder="0"
                                                            min="0"
                                                            step="0.01"
                                                            className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                                            required
                                                        />
                                                        <select
                                                            value={formData.moneda}
                                                            onChange={(e) =>
                                                                setFormData({ ...formData, moneda: e.target.value as 'CLP' | 'USD' })
                                                            }
                                                            className="w-24 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                                        >
                                                            <option value="CLP">CLP</option>
                                                            <option value="USD">USD</option>
                                                        </select>
                                                    </div>
                                                    {formData.moneda === 'USD' && (
                                                        <p className="text-xs mt-2 text-blue-300">
                                                            {rateLoading && 'Obteniendo tipo de cambio…'}
                                                            {!rateLoading && previewCLP !== null && (
                                                                <>≈ {formatCurrency(previewCLP)} · 1 USD = ${rate?.toLocaleString('es-CL')} (dólar observado)</>
                                                            )}
                                                            {!rateLoading && previewCLP === null && rate && 'Ingresa el monto en USD para ver la conversión'}
                                                            {!rateLoading && !rate && 'No se pudo obtener el tipo de cambio'}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Estado de pago */}
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="checkbox"
                                                        id="estadoPago"
                                                        checked={formData.estadoPago}
                                                        onChange={(e) => setFormData({ ...formData, estadoPago: e.target.checked })}
                                                        className="w-4 h-4 rounded border-white/10 bg-white/5 text-blue-500 focus:ring-2 focus:ring-blue-500/50"
                                                    />
                                                    <label htmlFor="estadoPago" className="text-sm text-gray-300">
                                                        Marcar como pagado
                                                    </label>
                                                </div>

                                                {/* Fijo / recurrente */}
                                                <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3">
                                                    <input
                                                        type="checkbox"
                                                        id="recurrente"
                                                        checked={formData.recurrente}
                                                        onChange={(e) => setFormData({ ...formData, recurrente: e.target.checked })}
                                                        className="w-4 h-4 rounded border-white/10 bg-white/5 text-blue-500 focus:ring-2 focus:ring-blue-500/50"
                                                    />
                                                    <label htmlFor="recurrente" className="flex items-center gap-2 text-sm text-gray-300">
                                                        <Repeat className="w-4 h-4 text-blue-400" />
                                                        Fijo mensual (se repite solo cada mes)
                                                    </label>
                                                </div>

                                                {/* Descripción */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                                        Descripción (opcional)
                                                    </label>
                                                    <textarea
                                                        value={formData.descripcionAdicional}
                                                        onChange={(e) =>
                                                            setFormData({ ...formData, descripcionAdicional: e.target.value })
                                                        }
                                                        placeholder="Detalles adicionales..."
                                                        rows={3}
                                                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-none"
                                                    />
                                                </div>

                                                {/* Error */}
                                                {error && (
                                                    <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                                                        <p className="text-red-400 text-sm">{error}</p>
                                                    </div>
                                                )}

                                                {/* Botones */}
                                                <div className="flex gap-3 pt-4">
                                                    <button
                                                        type="button"
                                                        onClick={() => setIsOpen(false)}
                                                        className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-gray-300 hover:bg-white/10 transition-colors"
                                                    >
                                                        Cancelar
                                                    </button>
                                                    <button
                                                        type="submit"
                                                        disabled={isLoading}
                                                        className={cn(
                                                            'flex-1 px-4 py-2 rounded-lg font-medium transition-all',
                                                            'bg-gradient-to-r from-blue-500 to-purple-500',
                                                            'text-white shadow-lg shadow-blue-500/30',
                                                            'hover:shadow-blue-500/50',
                                                            'disabled:opacity-50 disabled:cursor-not-allowed',
                                                            'flex items-center justify-center gap-2'
                                                        )}
                                                    >
                                                        {isLoading ? (
                                                            <>
                                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                                Guardando...
                                                            </>
                                                        ) : (
                                                            'Agregar'
                                                        )}
                                                    </button>
                                                </div>
                                            </form>
                                        )}
                                    </CardContent>
                                </Card>
                            </motion.div>
                        </div>
                    </>
                )}
            </AnimatePresence>
        </>
    );
}
