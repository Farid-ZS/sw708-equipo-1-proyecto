import useEmblaCarousel from 'embla-carousel-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCatalogo } from '../../context/catalogoContext.ts'
import { useSede } from '../../context/sedeContext.ts'
import type { Sede } from '../../data/sedes.mock.ts'
import styles from './CinesCarousel.module.scss'

interface Props {
  sedes: Sede[]
}

export function CinesCarousel({ sedes }: Props) {
  const { funciones } = useCatalogo()
  const { sede: sedeActual, seleccionarSede } = useSede()
  const navigate = useNavigate()

  const [emblaRef, emblaApi] = useEmblaCarousel({ align: 'start', dragFree: true, containScroll: 'trimSnaps' })
  const [puedeAnterior, setPuedeAnterior] = useState(false)
  const [puedeSiguiente, setPuedeSiguiente] = useState(false)

  const actualizar = useCallback(() => {
    if (!emblaApi) return
    setPuedeAnterior(emblaApi.canScrollPrev())
    setPuedeSiguiente(emblaApi.canScrollNext())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    emblaApi.on('select', actualizar).on('reInit', actualizar)
    actualizar()
    return () => {
      emblaApi.off('select', actualizar).off('reInit', actualizar)
    }
  }, [emblaApi, actualizar])

  if (sedes.length === 0) return null

  return (
    <div className={styles.carrusel}>
      <div className={styles.viewport} ref={emblaRef}>
        <div className={styles.pista}>
          {sedes.map((s) => {
            const activa = sedeActual?.id === s.id
            const totalFunciones = funciones.filter((f) => f.sedeId === s.id).length
            return (
              <article key={s.id} className={activa ? styles.cardActiva : styles.card}>
                <div className={styles.top}>
                  <span className={styles.ciudad}>{s.ciudad}</span>
                  {activa && <span className={styles.badge}>Tu cine</span>}
                </div>
                <h3>{s.nombre}</h3>
                <p className={styles.dir}>{s.direccion}</p>
                <div className={styles.meta}>
                  <span>{s.salas} salas</span>
                  <span>{s.formatos.join(' · ')}</span>
                  <span>{totalFunciones} funciones</span>
                </div>
                <button
                  type="button"
                  className={styles.btn}
                  onClick={() => {
                    seleccionarSede(s)
                    navigate(`/cines/${s.id}`)
                  }}
                >
                  Ver cartelera del cine
                </button>
              </article>
            )
          })}
        </div>
      </div>

      {puedeAnterior && (
        <button
          type="button"
          className={`${styles.flecha} ${styles.anterior}`}
          onClick={() => emblaApi?.scrollPrev()}
          aria-label="Anterior"
        >
          ‹
        </button>
      )}
      {puedeSiguiente && (
        <button
          type="button"
          className={`${styles.flecha} ${styles.siguiente}`}
          onClick={() => emblaApi?.scrollNext()}
          aria-label="Siguiente"
        >
          ›
        </button>
      )}
    </div>
  )
}

