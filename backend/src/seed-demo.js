// Datos de la demostración final: 1 docente, 1.° A (28 alumnos) y 3.° C (32 alumnos).
// Todos los alumnos tienen al menos 3 lecturas completadas, con resultados distintos, y entre los dos
// cursos hay alumnos en los tres estados del semáforo, con rachas largas, cortas y perdidas, algunos con
// la última lectura asignada sin hacer y palabras buscadas en el diccionario.
//
// Los emails de los alumnos son de la familia (el adulto responsable que acepta los términos), no del chico:
// familia.<apellido>.<curso><número>@lectur.test. No incluyen el nombre del alumno.
//
// Las fechas se calculan hacia atrás desde hoy: conviene correrlo el mismo día de la demo (o el anterior).
// Se puede correr las veces que se quiera: borra los alumnos anteriores del docente y los vuelve a crear.
// Uso: `npm run seed:demo` (carga también los textos y el diccionario).
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import { config } from './config.js'
import { createPool } from './db.js'
import { migrate } from './migrate.js'
import { hoyEn } from './lib/racha.js'
import { mezcla } from './lib/preguntas.js'
import { calcularResultado, estadoPorPuntaje } from './lib/semaforo.js'
import { normalizar } from './lib/diccionario.js'
import { VERSION_TERMINOS } from './lib/terminos.js'

export const PASSWORD_DEMO = 'lectur1234'
export const DOCENTE_DEMO = { nombre: 'Valentina Gómez', email: 'docente@lectur.test' }
export const CURSOS_DEMO = [
  { nombre: '1.° A', grado: 1, codigo: '1a', alumnos: 28 },
  { nombre: '3.° C', grado: 3, codigo: '3c', alumnos: 32 },
]

// Alumnos con credencial para mostrar la vista del alumno. Cada uno tiene un perfil distinto.
export const CREDENCIALES_DEMO = [
  {
    nombre: 'Martina Benítez',
    email: 'familia.benitez.1a01@lectur.test',
    curso: '1.° A',
    perfil: 'verde, racha larga, última lectura sin hacer',
  },
  {
    nombre: 'Bautista Herrera',
    email: 'familia.herrera.1a02@lectur.test',
    curso: '1.° A',
    perfil: 'amarillo, racha corta, última lectura sin hacer',
  },
  {
    nombre: 'Emma Giménez',
    email: 'familia.gimenez.3c01@lectur.test',
    curso: '3.° C',
    perfil: 'verde, racha larga, última lectura sin hacer',
  },
  {
    nombre: 'Thiago Sosa',
    email: 'familia.sosa.3c02@lectur.test',
    curso: '3.° C',
    perfil: 'rojo, racha perdida, última lectura sin hacer',
  },
]

const NOMBRES = [
  'Mateo',
  'Sofía',
  'Lucas',
  'Valentina',
  'Santiago',
  'Camila',
  'Joaquín',
  'Isabella',
  'Benjamín',
  'Julieta',
  'Nicolás',
  'Renata',
  'Facundo',
  'Abril',
  'Tomás',
  'Delfina',
  'Lautaro',
  'Olivia',
  'Agustín',
  'Pilar',
  'Franco',
  'Jazmín',
  'Ignacio',
  'Candela',
  'Dante',
  'Milagros',
  'Ciro',
  'Luna',
  'Gael',
  'Bianca',
  'Simón',
  'Antonella',
  'Felipe',
  'Zoe',
  'Máximo',
  'Alma',
  'Ramiro',
  'Guadalupe',
  'Lisandro',
  'Emilia',
  'Teo',
  'Catalina',
  'Bruno',
  'Malena',
  'Octavio',
  'Julia',
  'Alan',
  'Rocío',
  'Iván',
  'Josefina',
]
const APELLIDOS = [
  'Pérez',
  'Ruiz',
  'Díaz',
  'Ortiz',
  'Romero',
  'Torres',
  'Álvarez',
  'Castro',
  'Molina',
  'Rojas',
  'Flores',
  'Acosta',
  'Medina',
  'Silva',
  'Vega',
  'Ríos',
  'Núñez',
  'Cabrera',
  'Ledesma',
  'Paz',
  'Peralta',
  'Aguirre',
  'Luna',
  'Correa',
  'Domínguez',
  'Maldonado',
  'Suárez',
  'Campos',
  'Ibarra',
  'Funes',
  'Navarro',
  'Godoy',
  'Bravo',
  'Arias',
  'Villalba',
  'Juárez',
  'Cardozo',
  'Escobar',
  'Figueroa',
  'Quiroga',
  'Márquez',
  'Montenegro',
  'Barrios',
  'Córdoba',
  'Salazar',
  'Valdez',
  'Coronel',
  'Ferreyra',
  'Lemos',
  'Mansilla',
]

// Perfiles de cada curso: [estado del semáforo, racha, cantidad, de cuántos queda la última lectura sin hacer].
//   larga: de 10 a 14 días seguidos leyendo. media: de 5 a 8. corta: 1 o 2 días seguidos (y lecturas de días
//   anteriores). perdida: leyó varios días seguidos, pero hace 3 o más días de clase que no completa nada.
const PERFILES = {
  '1.° A': [
    ['verde', 'larga', 4, 2],
    ['verde', 'media', 4, 1],
    ['verde', 'corta', 3, 1],
    ['verde', 'perdida', 1, 0],
    ['amarillo', 'larga', 1, 0],
    ['amarillo', 'media', 3, 1],
    ['amarillo', 'corta', 3, 1],
    ['amarillo', 'perdida', 2, 1],
    ['rojo', 'media', 1, 0],
    ['rojo', 'corta', 2, 1],
    ['rojo', 'perdida', 4, 2],
  ],
  '3.° C': [
    ['verde', 'larga', 5, 2],
    ['verde', 'media', 4, 1],
    ['verde', 'corta', 3, 1],
    ['verde', 'perdida', 2, 1],
    ['amarillo', 'larga', 1, 0],
    ['amarillo', 'media', 3, 1],
    ['amarillo', 'corta', 3, 1],
    ['amarillo', 'perdida', 3, 1],
    ['rojo', 'media', 1, 0],
    ['rojo', 'corta', 2, 1],
    ['rojo', 'perdida', 5, 2],
  ],
}

// Generador pseudoaleatorio con semilla: la demo sale siempre igual.
function azar(semilla) {
  let a = semilla >>> 0
  const siguiente = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    siguiente,
    entero: (min, max) => min + Math.floor(siguiente() * (max - min + 1)),
    elegir: (lista) => lista[Math.floor(siguiente() * lista.length)],
    mezclar: (lista) => {
      const c = [...lista]
      for (let i = c.length - 1; i > 0; i--) {
        const j = Math.floor(siguiente() * (i + 1))
        ;[c[i], c[j]] = [c[j], c[i]]
      }
      return c
    },
  }
}

const sinTildes = (s) =>
  s
    .toLowerCase()
    .split('ñ')
    .map((p) => p.normalize('NFD').replace(/[̀-ͯ]/g, ''))
    .join('n')

// Los últimos `n` días de clase (lunes a viernes) hasta `hoy`, del más viejo al más nuevo.
export function diasHabiles(hoy, n) {
  const dias = []
  let t = Date.UTC(Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7)) - 1, Number(hoy.slice(8, 10)))
  while (dias.length < n) {
    if (![0, 6].includes(new Date(t).getUTCDay())) dias.unshift(new Date(t).toISOString().slice(0, 10))
    t -= 86400000
  }
  return dias
}

// Qué días lee un alumno según su racha. Los números son "días de clase hacia atrás": 0 es hoy, 1 el día anterior.
function diasDeLectura(racha, rnd, indice) {
  if (racha === 'larga') return Array.from({ length: rnd.entero(10, 14) }, (_, i) => i)
  if (racha === 'media') {
    const largo = rnd.entero(5, 8)
    const desfase = indice % 3 === 0 ? 1 : 0 // algunos todavía no leyeron hoy (la racha sigue en riesgo)
    return Array.from({ length: largo }, (_, i) => i + desfase)
  }
  if (racha === 'corta') {
    const seguidos = rnd.entero(1, 2)
    const actuales = Array.from({ length: seguidos }, (_, i) => i)
    return [...actuales, seguidos + 2, seguidos + 4, ...(rnd.siguiente() < 0.5 ? [seguidos + 5] : [])]
  }
  // perdida: tres o más días seguidos, y después nada
  const hace = rnd.entero(3, 6)
  return Array.from({ length: rnd.entero(3, 7) }, (_, i) => hace + i)
}

// Niveles de acierto (proporción de preguntas) de las lecturas anteriores a la última, según el estado final.
const NIVELES_PREVIOS = {
  verde: [0.5, 0.6, 0.75, 0.85, 1],
  amarillo: [0.25, 0.5, 0.6, 0.75, 0.85],
  rojo: [0.12, 0.25, 0.25, 0.5, 0.6],
}
const NIVEL_FINAL = { verde: [0.75, 0.85, 1], amarillo: [0.5, 0.6], rojo: [0.12, 0.25] }

const puntajeDe = (k, n) => Math.round((k / n) * 100) / 10

// Cantidad de aciertos de un cuestionario de `n` preguntas. En la última lectura se fuerza el estado.
// Se evitan los puntajes que el alumno ya sacó (`usados`), para que sus resultados sean distintos.
function aciertos(n, nivel, forzar, usados) {
  const k0 = Math.min(n, Math.max(0, Math.round(nivel * n)))
  const todos = Array.from({ length: n + 1 }, (_, k) => k)
  const validos = (forzar ? todos.filter((k) => estadoPorPuntaje(puntajeDe(k, n)) === forzar) : todos).sort(
    (x, y) => Math.abs(x - k0) - Math.abs(y - k0),
  )
  return validos.find((k) => !usados.has(puntajeDe(k, n))) ?? validos[0]
}

// Respuestas de un alumno que acierta `k` preguntas elegidas al azar.
function responder(preguntas, k, rnd) {
  const aciertan = new Set(rnd.mezclar(preguntas.map((p) => p.id)).slice(0, k))
  return preguntas.map((p) => {
    const ok = aciertan.has(p.id)
    if (p.formato === 'orden') {
      const n = p.opciones.length
      const perm = mezcla(p.id, n)
      const correcto = Array.from({ length: n }, (_, i) => perm.indexOf(i))
      return { preguntaId: p.id, orden: ok ? correcto : [...correcto].reverse() }
    }
    return { preguntaId: p.id, opcion: ok ? p.correcta : (p.correcta + 1) % p.opciones.length }
  })
}

// Lista de alumnos de un curso: nombre, email de la familia y perfil.
function armarAlumnos(curso) {
  const perfiles = PERFILES[curso.nombre].flatMap(([estado, racha, cantidad, pendientes]) =>
    Array.from({ length: cantidad }, (_, i) => ({ estado, racha, pendiente: i < pendientes })),
  )
  const rnd = azar(curso.grado * 1000 + 7)
  const mezclados = rnd.mezclar(perfiles)
  const fijos = CREDENCIALES_DEMO.filter((c) => c.curso === curso.nombre)
  // Las credenciales ocupan los primeros lugares con un perfil a medida.
  const perfilesFijos =
    curso.grado === 1
      ? [
          { estado: 'verde', racha: 'larga', pendiente: true },
          { estado: 'amarillo', racha: 'corta', pendiente: true },
        ]
      : [
          { estado: 'verde', racha: 'larga', pendiente: true },
          { estado: 'rojo', racha: 'perdida', pendiente: true },
        ]
  for (const p of perfilesFijos) {
    const i = mezclados.findIndex(
      (x) => x.estado === p.estado && x.racha === p.racha && x.pendiente === p.pendiente,
    )
    if (i === -1) throw new Error(`Perfil de credencial sin lugar: ${p.estado} ${p.racha}`)
    mezclados.splice(i, 1)
  }
  const lista = [...perfilesFijos, ...mezclados]
  // Nombres sin repetir dentro del curso: cada alumno toma un nombre distinto de la lista.
  const nombres = rnd.mezclar(NOMBRES)
  const apellidos = rnd.mezclar(APELLIDOS)
  const alumnos = []
  for (let i = 0; i < lista.length; i++) {
    const numero = String(i + 1).padStart(2, '0')
    let nombre
    let email
    if (i < fijos.length) {
      nombre = fijos[i].nombre
      email = fijos[i].email
    } else {
      nombre = `${nombres[i]} ${apellidos[(i * 7 + curso.grado) % apellidos.length]}`
      email = `familia.${sinTildes(nombre.split(' ').slice(1).join(' '))}.${curso.codigo}${numero}@lectur.test`
    }
    alumnos.push({ nombre, email, ...lista[i], indice: i })
  }
  return alumnos
}

export async function seedDemoFinal(pool, { hoy = hoyEn(config.zonaHoraria), docente = DOCENTE_DEMO } = {}) {
  const hash = await bcrypt.hash(PASSWORD_DEMO, 10)
  const zona = config.zonaHoraria
  const dias = diasHabiles(hoy, 30)
  const fecha = (offset) => dias[dias.length - 1 - offset]
  const en = (dia, hora) => [`${dia} ${hora}`, zona]

  const d = await pool.query(
    `INSERT INTO usuarios (nombre, email, password_hash, rol, acepto_terminos_version, acepto_terminos_en)
     VALUES ($1, $2, $3, 'docente', $4, now())
     ON CONFLICT (email) DO UPDATE SET nombre = EXCLUDED.nombre, password_hash = EXCLUDED.password_hash,
       acepto_terminos_version = EXCLUDED.acepto_terminos_version, acepto_terminos_en = EXCLUDED.acepto_terminos_en
     RETURNING id`,
    [docente.nombre, docente.email, hash, VERSION_TERMINOS],
  )
  const docenteId = d.rows[0].id

  // Se borra todo lo anterior de este docente (alumnos con sus lecturas, resultados, rachas y consultas, y los cursos).
  await pool.query(`DELETE FROM usuarios WHERE rol = 'alumno' AND docente_id = $1`, [docenteId])
  await pool.query(`DELETE FROM cursos WHERE docente_id = $1`, [docenteId])
  await pool.query(`DELETE FROM alertas_vistas WHERE docente_id = $1`, [docenteId])

  const resumen = []
  for (const curso of CURSOS_DEMO) {
    const c = await pool.query(
      `INSERT INTO cursos (docente_id, nombre, grado) VALUES ($1, $2, $3) RETURNING id`,
      [docenteId, curso.nombre, curso.grado],
    )
    const cursoId = c.rows[0].id
    const textos = (
      await pool.query(`SELECT id, titulo FROM textos WHERE autor_id IS NULL AND grado = $1 ORDER BY id`, [
        curso.grado,
      ])
    ).rows
    if (textos.length < 16) throw new Error(`Faltan textos de ${curso.grado}.° grado: corré npm run seed`)
    const preguntasDe = new Map()
    for (const t of textos) {
      preguntasDe.set(
        t.id,
        (
          await pool.query(
            'SELECT id, tipo, formato, opciones, correcta FROM preguntas WHERE texto_id = $1 ORDER BY orden',
            [t.id],
          )
        ).rows,
      )
    }

    const alumnos = armarAlumnos(curso)
    const ids = []
    for (const a of alumnos) {
      const u = await pool.query(
        `INSERT INTO usuarios (nombre, email, password_hash, rol, grado, docente_id, curso_id, acepto_terminos_version, acepto_terminos_en)
         VALUES ($1, $2, $3, 'alumno', $4, $5, $6, $7, now()) RETURNING id`,
        [a.nombre, a.email, hash, String(curso.grado), docenteId, cursoId, VERSION_TERMINOS],
      )
      const alumnoId = u.rows[0].id
      ids.push(alumnoId)
      const rnd = azar(curso.grado * 100000 + a.indice * 31 + 5)

      const offsets = diasDeLectura(a.racha, rnd, a.indice).sort((x, y) => y - x) // del más viejo al más nuevo
      const hayPractica = offsets.length >= 6
      const tipos = offsets.map((_, i) => (hayPractica && i % 4 === 2 ? 'practica' : 'asig'))
      const nAsig = tipos.filter((t) => t === 'asig').length
      const desplazamiento = (a.indice * 3) % textos.length
      let vistas = 0
      const usados = new Set()
      let ultimoPuntaje = null
      for (const [i, offset] of offsets.entries()) {
        const texto = textos[(desplazamiento + i) % textos.length]
        const preguntas = preguntasDe.get(texto.id)
        const dia = fecha(offset)
        let k
        if (tipos[i] === 'asig') {
          vistas += 1
          const esUltima = vistas === nAsig
          const nivel = esUltima ? rnd.elegir(NIVEL_FINAL[a.estado]) : rnd.elegir(NIVELES_PREVIOS[a.estado])
          k = aciertos(preguntas.length, nivel, esUltima ? a.estado : null, usados)
          usados.add(puntajeDe(k, preguntas.length))
        } else {
          k = aciertos(preguntas.length, rnd.elegir([0.5, 0.75, 1]), null, new Set())
        }
        const r = calcularResultado(preguntas, responder(preguntas, k, rnd))
        const minutos = String(rnd.entero(5, 55)).padStart(2, '0')
        if (tipos[i] === 'asig') {
          const asig = await pool.query(
            `INSERT INTO asignaciones (texto_id, alumno_id, docente_id, con_cuestionario, estado, creada_en, completada_en)
             VALUES ($1, $2, $3, true, 'completada', ($4::timestamp AT TIME ZONE $5), ($6::timestamp AT TIME ZONE $7))
             RETURNING id`,
            [texto.id, alumnoId, docenteId, ...en(dia, '08:15'), ...en(dia, `10:${minutos}`)],
          )
          await pool.query(
            `INSERT INTO resultados (asignacion_id, puntaje, correctas, total, literal_completo, inferencial_completo, respuestas, creado_en)
             VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, ($8::timestamp AT TIME ZONE $9))`,
            [
              asig.rows[0].id,
              r.puntaje,
              r.correctas,
              r.total,
              r.literalCompleto,
              r.inferencialCompleto,
              JSON.stringify(r.detalle),
              ...en(dia, `10:${minutos}`),
            ],
          )
          ultimoPuntaje = r.puntaje
        } else {
          await pool.query(
            `INSERT INTO practicas (alumno_id, texto_id, con_cuestionario, correctas, total, respuestas, completada_en)
             VALUES ($1, $2, true, $3, $4, $5::jsonb, ($6::timestamp AT TIME ZONE $7))`,
            [
              alumnoId,
              texto.id,
              r.correctas,
              r.total,
              JSON.stringify(r.detalle),
              ...en(dia, `16:${minutos}`),
            ],
          )
        }
      }
      if (estadoPorPuntaje(ultimoPuntaje) !== a.estado)
        throw new Error(
          `${a.nombre}: el estado quedó ${estadoPorPuntaje(ultimoPuntaje)} y se esperaba ${a.estado}`,
        )

      // La última lectura asignada, sin hacer.
      if (a.pendiente) {
        const texto = textos[(desplazamiento + offsets.length) % textos.length]
        const desde = a.racha === 'perdida' ? fecha(Math.min(...offsets)) : fecha(0)
        await pool.query(
          `INSERT INTO asignaciones (texto_id, alumno_id, docente_id, con_cuestionario, estado, creada_en)
           VALUES ($1, $2, $3, true, 'pendiente', ($4::timestamp AT TIME ZONE $5))`,
          [texto.id, alumnoId, docenteId, ...en(desde, '11:00')],
        )
      }
      resumen.push({
        curso: curso.nombre,
        alumno: a.nombre,
        estado: a.estado,
        racha: a.racha,
        lecturas: offsets.length,
        pendiente: a.pendiente,
      })
    }

    // Palabras buscadas en el diccionario: unas pocas se repiten mucho y otras se buscan una vez.
    const vocab = [
      ...new Set(
        (await import('./seed-data.js')).textos
          .filter((t) => t.grado === curso.grado)
          .flatMap((t) => t.vocabulario),
      ),
    ]
    const rndPal = azar(curso.grado * 7919)
    const palabras = rndPal.mezclar(vocab).slice(0, 16)
    const pesos = [10, 9, 8, 7, 6, 5, 5, 4, 3, 3, 2, 2, 1, 1, 1, 1]
    for (const [i, palabra] of palabras.entries()) {
      const veces = Math.min(pesos[i], ids.length)
      const quienes = rndPal.mezclar(ids).slice(0, veces)
      for (const alumnoId of quienes) {
        const dia = fecha(rndPal.entero(0, 14))
        await pool.query(
          `INSERT INTO consultas (alumno_id, palabra_norm, palabra, encontrada, creada_en)
           VALUES ($1, $2, $3, true, ($4::timestamp AT TIME ZONE $5))`,
          [
            alumnoId,
            normalizar(palabra),
            palabra,
            ...en(dia, `${String(rndPal.entero(9, 17)).padStart(2, '0')}:20`),
          ],
        )
      }
    }
  }
  return resumen
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { seedBase } = await import('./seed.js')
  const pool = createPool(config.databaseUrl)
  await migrate(pool)
  await seedBase(pool)
  const resumen = await seedDemoFinal(pool)
  await pool.end()
  const porCurso = {}
  for (const r of resumen) {
    const c = (porCurso[r.curso] ??= { alumnos: 0, verde: 0, amarillo: 0, rojo: 0, sinHacer: 0 })
    c.alumnos += 1
    c[r.estado] += 1
    if (r.pendiente) c.sinHacer += 1
  }
  console.table(porCurso)
  console.log(`Demo lista: ${DOCENTE_DEMO.email} / ${PASSWORD_DEMO}. Credenciales de alumnos en el README.`)
}
