const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const envPath = path.join(process.cwd(), '.env.local');

console.log('Diagnóstico de Variables de Entorno');
console.log('-----------------------------------');
console.log(`Buscando archivo en: ${envPath}`);

if (fs.existsSync(envPath)) {
    console.log('✅ El archivo .env.local EXISTE');

    // Intentar leer contenido raw (sin imprimir secretos)
    const content = fs.readFileSync(envPath, 'utf8');
    console.log(`📄 Tamaño del archivo: ${content.length} bytes`);

    // Parsear
    const config = dotenv.parse(content);

    console.log('\nVerificando variables esperadas:');

    const checkVar = (name) => {
        const value = config[name];
        if (!value) {
            console.log(`❌ ${name}: NO ENCONTRADA o VACÍA`);
        } else {
            console.log(`✅ ${name}: ENCONTRADA (Longitud: ${value.length})`);
            if (name === 'DATABASE_URL' && !/^postgres(ql)?:\/\//.test(value)) {
                console.log('   ⚠️ WARNING: DATABASE_URL debería empezar con postgres://');
            }
        }
    };

    checkVar('DATABASE_URL');

} else {
    console.log('❌ El archivo .env.local NO EXISTE');
}
