const path = require('path')

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    // Genera un build "standalone" con solo las dependencias necesarias,
    // ideal para la imagen Docker que despliega Coolify.
    output: 'standalone',
    // Fija la raíz del proyecto para el trace del build standalone
    // (evita que Next.js infiera otra raíz al detectar varios lockfiles).
    outputFileTracingRoot: path.join(__dirname),
}

module.exports = nextConfig
