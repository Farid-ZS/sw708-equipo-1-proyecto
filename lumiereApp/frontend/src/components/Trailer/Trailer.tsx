import { useState } from 'react'
import type { Pelicula } from '../../data/peliculas.mock.ts'
import { trailerDe } from '../../data/trailers.ts'
import { Modal } from '../Modal/Modal.tsx'
import styles from './Trailer.module.scss'

interface Props {
  pelicula: Pick<Pelicula, 'id' | 'titulo' | 'trailer'>
  className?: string
}

export function BotonTrailer({ pelicula, className }: Props) {
  const [abierto, setAbierto] = useState(false)
  const { id, demo } = trailerDe(pelicula)

  return (
    <>
      <button type="button" className={className ?? styles.boton} onClick={() => setAbierto(true)}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13l10.5-6.5z" />
        </svg>
        Ver tráiler
      </button>

      <Modal abierto={abierto} alCerrar={() => setAbierto(false)} titulo={`Tráiler · ${pelicula.titulo}`} variante="video">
        <div className={styles.video}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
            title={`Tráiler de ${pelicula.titulo}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
        {demo && <p className={styles.nota}>Video de demostración (Blender Open Movies, CC BY).</p>}
      </Modal>
    </>
  )
}
