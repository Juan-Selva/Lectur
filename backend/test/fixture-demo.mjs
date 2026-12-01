// Datos de prueba para los tests (docente, dos cursos y tres alumnos). No es la demo: esa está en src/seed-demo.js.
import bcrypt from 'bcryptjs'

export async function seedDemo(pool) {
  const hash = await bcrypt.hash('lectur1234', 10)
  const docente = await pool.query(
    `INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES ('Valentina Gómez', 'docente@lectur.test', $1, 'docente')
     ON CONFLICT (email) DO UPDATE SET nombre = EXCLUDED.nombre RETURNING id`,
    [hash],
  )
  const cursos = {}
  for (const [nombre, grado] of [
    ['2.° A', 2],
    ['3.° B', 3],
  ]) {
    const { rows } = await pool.query(
      `INSERT INTO cursos (docente_id, nombre, grado) VALUES ($1, $2, $3)
       ON CONFLICT (docente_id, nombre) DO UPDATE SET grado = EXCLUDED.grado RETURNING id`,
      [docente.rows[0].id, nombre, grado],
    )
    cursos[nombre] = { id: rows[0].id, grado }
  }
  for (const [nombre, email, curso] of [
    ['Mateo Pérez', 'mateo@lectur.test', '2.° A'],
    ['Sofía Ruiz', 'sofia@lectur.test', '2.° A'],
    ['Lucas Díaz', 'lucas@lectur.test', '3.° B'],
  ]) {
    await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol, grado, docente_id, curso_id)
       VALUES ($1, $2, $3, 'alumno', $4, $5, $6)
       ON CONFLICT (email) DO UPDATE SET curso_id = EXCLUDED.curso_id, grado = EXCLUDED.grado`,
      [nombre, email, hash, String(cursos[curso].grado), docente.rows[0].id, cursos[curso].id],
    )
  }
}
