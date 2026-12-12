import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import styles from './TextoExpandible.module.scss'

interface Props {
  texto: string
  lineas?: number
  className?: string
  /** Si se pasa, al hacer clic en "Ver más…" ejecuta este callback (ej. abrir modal) en lugar de expandir en sitio. */
  alVerMas?: () => void
}

export function TextoExpandible({ texto, lineas = 2, className, alVerMas }: Props) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [expandido, setExpandido] = useState(false)
  const [truncado, setTruncado] = useState(false)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || expandido) return
    const medir = () => {
      setTruncado(el.scrollHeight > el.clientHeight + 1)
    }
    medir()
    const obs = new ResizeObserver(medir)
    obs.observe(el)
    return () => obs.disconnect()
  }, [texto, lineas, expandido])

  const mostrarBoton = truncado || expandido

  return (
    <div className={styles.contenedor}>
      <p
        ref={ref}
        className={`${styles.texto} ${expandido ? '' : styles.clamped} ${className ?? ''}`}
        style={!expandido ? ({ '--lineas': lineas } as CSSProperties) : undefined}
      >
        {texto}
      </p>
      {mostrarBoton && (
        <button
          type="button"
          className={styles.boton}
          onClick={(e) => {
            e.stopPropagation()
            if (alVerMas) alVerMas()
            else setExpandido((v) => !v)
          }}
        >
          {expandido ? 'Ver menos' : 'Ver más…'}
        </button>
      )}
    </div>
  )
}

