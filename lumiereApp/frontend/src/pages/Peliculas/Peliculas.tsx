import { useMemo, useState } from 'react'
import { PeliculaCard } from '../../components/PeliculaCard/PeliculaCard.tsx'
import { useCatalogo } from '../../context/catalogoContext.ts'
import { useSede } from '../../context/sedeContext.ts'
import type { Clasificacion, Pelicula } from '../../data/peliculas.mock.ts'
import styles from './Peliculas.module.scss'

type Seccion = Pelicula['estado']

const SECCIONES: { id: Seccion; texto: string }[] = [
  { id: 'cartelera', texto: 'En cartelera' },
  { id: 'preventa', texto: 'Preventa' },
  { id: 'proximamente', texto: 'Próximamente' },
]

const alternar = <T,>(lista: T[], valor: T) => (lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor])

interface GrupoProps<T extends string> {
  titulo: string
  opciones: T[]
  elegidas: T[]
  alCambiar: (elegidas: T[]) => void
}

function GrupoOpciones<T extends string>({ titulo, opciones, elegidas, alCambiar }: GrupoProps<T>) {
  return (
    <details className={styles.grupo}>
      <summary>
        {titulo}
        {elegidas.length > 0 && <span className={styles.cuenta}>{elegidas.length}</span>}
      </summary>
      <div className={styles.opciones}>
        {opciones.map((opcion) => (
          <label key={opcion} className={styles.opcion}>
            <input type="checkbox" checked={elegidas.includes(opcion)} onChange={() => alCambiar(alternar(elegidas, opcion))} />
            {opcion}
          </label>
        ))}
      </div>
    </details>
  )
}

export default function Peliculas() {
  const { peliculas, funciones } = useCatalogo()
  const { sede } = useSede()

  const [seccion, setSeccion] = useState<Seccion>('cartelera')
  const [busqueda, setBusqueda] = useState('')
  const [generos, setGeneros] = useState<string[]>([])
  const [idiomas, setIdiomas] = useState<string[]>([])
  const [formatos, setFormatos] = useState<string[]>([])
  const [censuras, setCensuras] = useState<Clasificacion[]>([])

  const opcionesGenero = useMemo(() => [...new Set(peliculas.flatMap((p) => p.generos))].sort(), [peliculas])
  const opcionesIdioma = useMemo(() => [...new Set(funciones.map((f) => f.idioma))].sort(), [funciones])
  const opcionesFormato = useMemo(() => [...new Set(funciones.map((f) => f.formato))].sort(), [funciones])
  const opcionesCensura = useMemo(
    () => [...new Set(peliculas.map((p) => p.clasificacion))].sort() as Clasificacion[],
    [peliculas]
  )

  const limpiar = () => {
    setBusqueda('')
    setGeneros([])
    setIdiomas([])
    setFormatos([])
    setCensuras([])
  }

  const hayFiltros = busqueda.trim().length > 0 || generos.length + idiomas.length + formatos.length + censuras.length > 0
  const filtroTexto = busqueda.trim().toLowerCase()

  const conFuncion = new Set(
    funciones
      .filter(
        (f) =>
          (!sede || f.sedeId === sede.id) &&
          (idiomas.length === 0 || idiomas.includes(f.idioma)) &&
          (formatos.length === 0 || formatos.includes(f.formato)),
      )
      .map((f) => f.peliculaId),
  )

  const resultado = peliculas.filter((p) => {
    const pasaSeccion = p.estado === seccion
    const pasaFuncion = seccion === 'proximamente' ? idiomas.length === 0 && formatos.length === 0 : conFuncion.has(p.id)
    const pasaGenero = generos.length === 0 || p.generos.some((g) => generos.includes(g))
    const pasaCensura = censuras.length === 0 || censuras.includes(p.clasificacion)
    const pasaTexto =
      !filtroTexto ||
      p.titulo.toLowerCase().includes(filtroTexto) ||
      p.sinopsis.toLowerCase().includes(filtroTexto) ||
      (p.director?.toLowerCase().includes(filtroTexto) ?? false)
    return pasaSeccion && pasaFuncion && pasaGenero && pasaCensura && pasaTexto
  })

  return (
    <section className={styles.pagina}>
      <header className={styles.cabecera}>
        <h1>Películas</h1>
        <p>{sede ? sede.nombre : 'Todos los cines'}</p>
      </header>

      <div className={styles.barra}>
        <div className={styles.secciones} role="tablist" aria-label="Sección">
          {SECCIONES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === seccion}
              className={s.id === seccion ? styles.seccionActiva : styles.seccion}
              onClick={() => setSeccion(s.id)}
            >
              {s.texto}
            </button>
          ))}
        </div>
        <p className={styles.total} aria-live="polite">
          {resultado.length} {resultado.length === 1 ? 'película' : 'películas'}
        </p>
      </div>

      <div className={styles.cuerpo}>
        <aside className={styles.filtros} aria-label="Filtros">
          <div className={styles.filtrosCabecera}>
            <h2>Filtrar por</h2>
            {hayFiltros && (
              <button type="button" className={styles.limpiar} onClick={limpiar}>
                Limpiar
              </button>
            )}
          </div>

          <input
            type="search"
            className={styles.buscar}
            placeholder="Buscar título o director…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar película"
          />

          <GrupoOpciones titulo="Género" opciones={opcionesGenero} elegidas={generos} alCambiar={setGeneros} />
          <GrupoOpciones titulo="Idioma" opciones={opcionesIdioma} elegidas={idiomas} alCambiar={setIdiomas} />
          <GrupoOpciones titulo="Formato" opciones={opcionesFormato} elegidas={formatos} alCambiar={setFormatos} />
          <GrupoOpciones titulo="Censura" opciones={opcionesCensura} elegidas={censuras} alCambiar={setCensuras} />
        </aside>

        {resultado.length > 0 ? (
          <div className={styles.grid}>
            {resultado.map((p) => (
              <PeliculaCard key={p.id} pelicula={p} />
            ))}
          </div>
        ) : (
          <p className={styles.vacio}>
            {hayFiltros ? 'No hay películas con esos filtros. Prueba quitando alguno.' : 'No hay películas en esta sección para este cine.'}
          </p>
        )}
      </div>
    </section>
  )
}
