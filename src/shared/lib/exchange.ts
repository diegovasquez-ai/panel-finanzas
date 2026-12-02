/**
 * Tipo de cambio USD → CLP.
 * Fuente primaria: dólar observado del Banco Central de Chile (mindicador.cl).
 * Fallback: open.er-api.com. Se cachea unos minutos para no golpear las APIs.
 * Uso exclusivo en el servidor.
 */

export interface RateResult {
    rate: number; // CLP por 1 USD
    source: string;
    fetchedAt: number;
}

let cache: RateResult | null = null;
const TTL_MS = 30 * 60 * 1000; // 30 minutos

async function fetchJson(url: string): Promise<any | null> {
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    }
}

async function fromMindicador(): Promise<RateResult | null> {
    const data = await fetchJson('https://mindicador.cl/api/dolar');
    const valor = data?.serie?.[0]?.valor;
    if (typeof valor === 'number' && valor > 0) {
        return { rate: valor, source: 'mindicador.cl (dólar observado)', fetchedAt: Date.now() };
    }
    return null;
}

async function fromErApi(): Promise<RateResult | null> {
    const data = await fetchJson('https://open.er-api.com/v6/latest/USD');
    const clp = data?.rates?.CLP;
    if (typeof clp === 'number' && clp > 0) {
        return { rate: clp, source: 'open.er-api.com', fetchedAt: Date.now() };
    }
    return null;
}

export async function getUsdToClpRate(): Promise<RateResult> {
    if (cache && Date.now() - cache.fetchedAt < TTL_MS) return cache;

    const result = (await fromMindicador()) || (await fromErApi());
    if (!result) {
        if (cache) return cache; // si ambas fallan, usa el último valor conocido
        throw new Error('No se pudo obtener el tipo de cambio USD→CLP');
    }
    cache = result;
    return result;
}
