import { Link } from 'react-router-dom'
import styles from './NoEncontrado.module.scss'

export default function NoEncontrado() {
  return (
    <section className={styles.pagina}>
      <div className={styles.cinta} aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <p className={styles.codigo}>404</p>
      <h1>Esta escena se quedó en la sala de edición</h1>
      <p>La página que buscas no existe o cambió de sala. Pero la función sigue.</p>
      <div className={styles.acciones}>
        <Link to="/peliculas" className={styles.pri}>
          Ver cartelera
        </Link>
        <Link to="/" className={styles.sec}>
          Volver al inicio
        </Link>
      </div>
    </section>
  )
}
