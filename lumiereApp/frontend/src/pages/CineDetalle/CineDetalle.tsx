import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Poster } from '../../components/Poster/Poster.tsx'
import { Restriccion } from '../../components/Restriccion/Restriccion.tsx'
import { useCatalogo } from '../../context/catalogoContext.ts'
import { useSede } from '../../context/sedeContext.ts'
import type { FuncionApi } from '../../services/api.ts'
import NoEncontrado from '../NoEncontrado/NoEncontrado.tsx'
import styles from './CineDetalle.module.scss'

function etiquetaDia(iso: string) {
  const d = new Date(`${iso}T00:00`)
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const dif = Math.round((d.getTime() - hoy.getTime()) / 86_400_000)
  return {
    dia: dif === 0 ? 'Hoy' : dif === 1 ? 'Mañana' : d.toLocaleDateString('es-PE', { weekday: 'short' }),
    fecha: d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }),
  }
}

const yaPaso = (f: FuncionApi) => new Date(`${f.fecha}T${f.hora}`) < new Date()

export default function CineDetalle() {
  const { id } = useParams()
  const { sedes, funciones, peliculas } = useCatalogo()
  const { sede: sedeActual, seleccionarSede } = useSede()
  const sede = sedes.find((s) => s.id === Number(id))
  const [fecha, setFecha] = useState('')


  if (!sede) return <NoEncontrado />

  const propias = funciones.filter((f) => f.sedeId === sede.id)
  const fechas = [...new Set(propias.map((f) => f.fecha))].sort()
  const fechaActiva = fechas.includes(fecha) ? fecha : fechas[0]
  const delDia = propias.filter((f) => f.fecha === fechaActiva)
  const idsPeliculas = [...new Set(delDia.map((f) => f.peliculaId))]
  const pelis = peliculas.filter((p) => idsPeliculas.includes(p.id))
  const esMiCine = sedeActual?.id === sede.id
  const mapaUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sede.direccion)}`

  return (
    <section className={styles.pagina}>
      <nav className={styles.miga}>
        <Link to="/nuestros-cines">← Todos los cines</Link>
      </nav>

      <header className={styles.cabecera}>
        <div>
          <p className={styles.eyebrow}>{sede.ciudad}</p>
          <h1>{sede.nombre}</h1>
          <p className={styles.direccion}>{sede.direccion}</p>
          <ul className={styles.servicios}>
            <li>{sede.salas} salas</li>
            {sede.formatos.map((f) => (
              <li key={f}>{f}</li>
            ))}
            <li>Dulcería con caja rápida</li>
            <li>Estacionamiento</li>
            <li>Accesible en silla de ruedas</li>
          </ul>
        </div>
        <div className={styles.cabeceraAcciones}>
          <a href={mapaUrl} target="_blank" rel="noopener noreferrer" className={styles.btnSec}>
            Cómo llegar
          </a>
          {esMiCine ? (
            <span className={styles.miCine}>★ Tu cine</span>
          ) : (
            <button type="button" className={styles.btnPri} onClick={() => seleccionarSede(sede)}>
              Elegir como mi cine
            </button>
          )}
        </div>
      </header>

      {fechas.length === 0 ? (
        <p className={styles.aviso}>Este cine aún no tiene funciones programadas.</p>
      ) : (
        <>
          <div className={styles.dias} role="tablist" aria-label="Día">
            {fechas.map((f) => {
              const { dia, fecha: corta } = etiquetaDia(f)
              return (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={f === fechaActiva}
                  className={f === fechaActiva ? styles.diaActivo : styles.dia}
                  onClick={() => setFecha(f)}
                >
                  <span>{dia}</span>
                  <strong>{corta}</strong>
                </button>
              )
            })}
          </div>

          <div className={styles.lista}>
            {pelis.map((p) => {
              const fns = delDia.filter((f) => f.peliculaId === p.id).sort((a, b) => a.hora.localeCompare(b.hora))
              const grupos = [...new Set(fns.map((f) => `${f.formato} · ${f.idioma}`))]
              return (
                <article key={p.id} className={styles.fila}>
                  <Link to={`/pelicula/${p.id}`} className={styles.posterLink} aria-label={`Ver ${p.titulo}`}>
                    <Poster pelicula={p} className={styles.poster} />
                  </Link>
                  <div className={styles.info}>
                    <h2>
                      <Link to={`/pelicula/${p.id}`}>{p.titulo}</Link> <Restriccion clasificacion={p.clasificacion} />
                    </h2>
                    <p className={styles.meta}>
                      {p.generos.join(' · ')} · {p.duracionMin} min
                    </p>
                    {grupos.map((g) => (
                      <div key={g} className={styles.grupo}>
                        <span className={styles.grupoNombre}>{g}</span>
                        <div className={styles.horas}>
                          {fns
                            .filter((f) => `${f.formato} · ${f.idioma}` === g)
                            .map((f) =>
                              yaPaso(f) ? (
                                <span key={f.id} className={styles.horaPasada} title="Ya empezó">
                                  {f.hora}
                                </span>
                              ) : (
                                <Link
                                  key={f.id}
                                  to={`/funciones/${f.id}`}
                                  className={styles.hora}
                                  title={`${f.sala} · S/ ${f.precio.toFixed(2)}`}
                                  onClick={() => !esMiCine && seleccionarSede(sede)}
                                >
                                  {f.hora}
                                </Link>
                              ),
                            )}
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
