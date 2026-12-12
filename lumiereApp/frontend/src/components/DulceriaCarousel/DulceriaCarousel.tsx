import useEmblaCarousel from 'embla-carousel-react'
import { useCallback, useEffect, useState } from 'react'
import type { ProductoConfiteria } from '../../services/api.ts'
import { DulceriaCard } from '../DulceriaCard/DulceriaCard.tsx'
import styles from './DulceriaCarousel.module.scss'

interface Props {
  productos: ProductoConfiteria[]
}

export function DulceriaCarousel({ productos }: Props) {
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

  if (productos.length === 0) return null

  return (
    <div className={styles.carrusel}>
      <div className={styles.viewport} ref={emblaRef}>
        <div className={styles.pista}>
          {productos.map((prod) => (
            <div key={prod.id} className={styles.slide}>
              <DulceriaCard producto={prod} />
            </div>
          ))}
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
