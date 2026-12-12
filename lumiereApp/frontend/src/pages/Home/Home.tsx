import { Link, useNavigate } from 'react-router-dom'
import { CinesCarousel } from '../../components/CinesCarousel/CinesCarousel.tsx'
import { DulceriaCarousel } from '../../components/DulceriaCarousel/DulceriaCarousel.tsx'
import { HeroCarousel } from '../../components/HeroCarousel/HeroCarousel.tsx'
import { PeliculaCard } from '../../components/PeliculaCard/PeliculaCard.tsx'
import { PeliculaCarousel } from '../../components/PeliculaCarousel/PeliculaCarousel.tsx'
import { useCatalogo } from '../../context/catalogoContext.ts'
import { useSede } from '../../context/sedeContext.ts'
import styles from './Home.module.scss'

export default function Home() {
  const { peliculas, productos, sedes } = useCatalogo()
  const { sede, requerirSede } = useSede()
  const navigate = useNavigate()

  const enCartelera = peliculas.filter((p) => p.estado === 'cartelera')
  const enPreventa = peliculas.filter((p) => p.estado === 'preventa')
  const proximamente = peliculas.filter((p) => p.estado === 'proximamente')
  const destacadas = enCartelera.slice(0, 4)
  const combosDestacados = productos.filter((p) => p.destacado || p.categoria === 'combos')

  return (
    <>
      <HeroCarousel peliculas={destacadas} />

      <section id="cartelera" className={styles.seccion}>
        <h2>Cartelera</h2>
        <p className={styles.sedeActual}>
          {sede ? `Películas disponibles en ${sede.nombre}` : 'Elige tu cine para ver horarios y disponibilidad'}
        </p>

        <div className={styles.grid}>
          {enCartelera.map((p) => (
            <PeliculaCard key={p.id} pelicula={p} />
          ))}
        </div>
      </section>

      {enPreventa.length > 0 && (
        <>
          <div className={styles.divisor}>
            <Link
              to="/peliculas"
              className={styles.verMas}
              onClick={(e) => {
                e.preventDefault()
                requerirSede(() => navigate('/peliculas'))
              }}
            >
              Ver toda la cartelera
            </Link>
          </div>

          <section id="preventa" className={`${styles.seccion} ${styles.sinLinea}`}>
            <h2>Preventa</h2>
            <p className={styles.sedeActual}>Compra ya tus boletos para estos estrenos</p>

            <PeliculaCarousel peliculas={enPreventa} />
          </section>
        </>
      )}

      {combosDestacados.length > 0 && (
        <section id="dulceria" className={styles.seccion}>
          <h2>Dulcería Lumiere</h2>
          <p className={styles.sedeActual}>Combos recién hechos listos para recoger antes de tu función</p>
          <DulceriaCarousel productos={combosDestacados} />
          <div className={styles.divisor}>
            <Link to="/dulceria" className={styles.verMas}>
              Explorar toda la dulcería
            </Link>
          </div>
        </section>
      )}

      <section id="proximamente" className={styles.seccion}>
        <h2>Próximamente</h2>
        <PeliculaCarousel peliculas={proximamente} />
      </section>

      {sedes.length > 0 && (
        <section id="cines" className={styles.seccion}>
          <h2>Nuestros Cines</h2>
          <p className={styles.sedeActual}>Elige el complejo Lumiere más cercano a ti</p>
          <CinesCarousel sedes={sedes} />
        </section>
      )}
    </>
  )
}
