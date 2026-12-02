/**
 * Color por categoría. Vive aquí y no dentro de un componente porque lo usan
 * varias secciones: si una categoría cambia de color en un sitio y no en el
 * otro, el panel se lee como si fueran categorías distintas.
 */
export const CATEGORY_COLORS: Record<string, string> = {
    Publicidad: '#3b82f6',
    Agente: '#8b5cf6',
    'Agentes de IA': '#8b5cf6',
    Software: '#10b981',
    Servidores: '#f59e0b',
    Servicios: '#f59e0b',
    Comida: '#ef4444',
    'Uso personal': '#ec4899',
    Mantenimiento: '#0ea5e9',
    'Tarjeta de crédito': '#a855f7',
    Regalos: '#f43f5e',
    Hobbie: '#14b8a6',
    Mentoria: '#eab308',
};

export const colorFor = (categoria: string) => CATEGORY_COLORS[categoria] || '#6b7280';
