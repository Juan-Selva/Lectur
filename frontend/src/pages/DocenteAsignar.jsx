import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Boton, Cargando, Mensaje, Tarjeta } from '../components/ui.jsx'
import { api } from '../lib/api.js'
import { useCursos } from '../lib/cursos.jsx'
import { CATEGORIAS } from '../lib/categorias.js'
import { textosDeGrado } from '../lib/grados.js'
import FiltroGrado from '../components/FiltroGrado.jsx'

export default function DocenteAsignar() {
  const [textos, setTextos] = useState(null)
  const [alumnos, setAlumnos] = useState(null)
  const [textoId, setTextoId] = useState('')
  const [categoria, setCategoria] = useState('')
  const [gradoElegido, setGradoElegido] = useState(undefined) // undefined = todavía sin tocar
  const [sel, setSel] = useState([])
  const [conCuestionario, setCon] = useState(true)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  const { cursos, cursoId } = useCursos()
  // Si hay un curso elegido, su grado manda; si no, el docente elige el grado.
  const gradoCurso = cursos.find((c) => String(c.id) === cursoId)?.grado ?? null

  useEffect(() => {
    api
      .textos()
      .then((t) => setTextos(t.textos))
      .catch((e) => setError(e.message))
  }, [])
  useEffect(() => {
    api
      .semaforo(cursoId)
      .then((s) => {
        setAlumnos(s.alumnos)
        setSel([])
        setTextoId('') // el grado puede cambiar con el curso, y el texto elegido ya no corresponder
      })
      .catch((e) => setError(e.message))
  }, [cursoId])

  if (!textos || !alumnos) return error ? <Mensaje>{error}</Mensaje> : <Cargando />

  // Un texto solo se puede asignar a alumnos de su grado: el grado sale del curso o se elige acá,
  // y tanto los textos como los alumnos que se muestran son siempre de ese grado.
  const gradosDeAlumnos = [...new Set(alumnos.map((a) => Number(a.grado)))]
  const grado =
    gradoCurso ??
    (gradoElegido === undefined ? (gradosDeAlumnos.length === 1 ? gradosDeAlumnos[0] : null) : gradoElegido)
  const alumnosDelGrado = grado ? alumnos.filter((a) => Number(a.grado) === grado) : []
  const visibles = grado
    ? textosDeGrado(textos, grado).filter((t) => !categoria || t.categoria === categoria)
    : []
  const texto = textos.find((t) => String(t.id) === textoId)
  const sinPreguntas = texto && texto.cantidad_preguntas === 0
  const cuestionario = conCuestionario && !sinPreguntas
  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  async function asignar() {
    setError('')
    setOk('')
    try {
      const r = await api.asignar({
        textoId: Number(textoId),
        alumnoIds: sel,
        conCuestionario: cuestionario,
      })
      setOk(`Asignaste el texto a ${r.asignadas} alumno${r.asignadas > 1 ? 's' : ''}.`)
      setSel([])
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Asignar lectura</h1>
      <Tarjeta className="space-y-4">
        {gradoCurso ? (
          <p className="text-sm text-slate-600">
            Se muestran los textos de {gradoCurso}.º grado, el grado de este curso.
          </p>
        ) : (
          <>
            <FiltroGrado
              valor={grado}
              sinTodos
              onCambiar={(g) => {
                setGradoElegido(g)
                setTextoId('')
                setSel([])
              }}
            />
            {!grado && (
              <p className="text-sm text-slate-600">
                Elegí el grado para ver los textos y los alumnos a los que podés asignarlos.
              </p>
            )}
          </>
        )}
        <label className="block text-sm font-medium">
          Categoría
          <select
            value={categoria}
            onChange={(e) => {
              setCategoria(e.target.value)
              setTextoId('')
            }}
            className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base"
          >
            <option value="">Todas</option>
            {CATEGORIAS.map((c) => (
              <option key={c.valor} value={c.valor}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Texto
          <select
            value={textoId}
            disabled={!grado}
            onChange={(e) => setTextoId(e.target.value)}
            className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base"
          >
            <option value="">Elegí un texto…</option>
            <optgroup label="Mis textos">
              {visibles
                .filter((t) => t.propio)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.titulo}
                  </option>
                ))}
            </optgroup>
            <optgroup label="Textos de Lectur">
              {visibles
                .filter((t) => !t.propio)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.titulo}
                  </option>
                ))}
            </optgroup>
          </select>
        </label>
        <p className="text-sm text-slate-600">
          ¿No está el que necesitás?{' '}
          <Link to="/docente/textos" className="font-semibold text-brand underline">
            Escribí uno propio
          </Link>
          .
        </p>

        <label className="flex items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            className="size-4 accent-brand"
            checked={cuestionario}
            disabled={sinPreguntas}
            onChange={(e) => setCon(e.target.checked)}
          />
          Con cuestionario (genera evaluación en el semáforo)
        </label>
        {sinPreguntas && (
          <p className="text-sm text-slate-500">
            Este texto no tiene preguntas, se asignará solo para leer.
          </p>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Alumnos</legend>
          {alumnos.length === 0 && (
            <p className="text-sm text-slate-500">Todavía no tenés alumnos.</p>
          )}
          {alumnos.length > 0 && grado && alumnosDelGrado.length === 0 && (
            <p className="text-sm text-slate-500">No tenés alumnos de {grado}.º grado.</p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {alumnosDelGrado.map((a) => (
              <label
                key={a.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-brand"
                  checked={sel.includes(a.id)}
                  onChange={() => toggle(a.id)}
                />
                {a.nombre}
              </label>
            ))}
          </div>
          {alumnosDelGrado.length > 0 && (
            <button
              type="button"
              className="mt-2 text-sm font-semibold text-brand hover:underline"
              onClick={() =>
                setSel(sel.length === alumnosDelGrado.length ? [] : alumnosDelGrado.map((a) => a.id))
              }
            >
              {sel.length === alumnosDelGrado.length ? 'Quitar todos' : 'Elegir todos'}
            </button>
          )}
        </fieldset>
        <Mensaje>{error}</Mensaje>
        <Mensaje tipo="ok">{ok}</Mensaje>
        <Boton disabled={!textoId || sel.length === 0} onClick={asignar}>
          Asignar
        </Boton>
      </Tarjeta>
    </div>
  )
}
