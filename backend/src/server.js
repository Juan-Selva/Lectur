import { config } from './config.js'
import { createPool } from './db.js'
import { migrate } from './migrate.js'
import { seedBase } from './seed.js'
import { createApp } from './app.js'

const pool = createPool(config.databaseUrl)
await migrate(pool)
// Cargar textos y diccionario es lento sobre una base remota: solo se hace si la base está vacía
// o si se pide con SEED_ON_START=true (docker-compose lo activa para desarrollo local).
const { rows: hayTextos } = await pool.query('SELECT 1 FROM textos LIMIT 1')
if (!hayTextos.length || process.env.SEED_ON_START === 'true') await seedBase(pool)
createApp({ pool }).listen(config.port, () => console.log(`API de Lectur en http://localhost:${config.port}`))

