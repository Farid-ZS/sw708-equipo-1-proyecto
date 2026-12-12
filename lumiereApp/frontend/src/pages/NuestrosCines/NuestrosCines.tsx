import { CinesCarousel } from '../../components/CinesCarousel/CinesCarousel.tsx'
import { useCatalogo } from '../../context/catalogoContext.ts'
import styles from './NuestrosCines.module.scss'

export default function NuestrosCines() {
  const { sedes } = useCatalogo()
  const ciudades = [...new Set(sedes.map((s) => s.ciudad))]

  return (
    <section className={styles.pagina}>
      <header className={styles.cabecera}>
        <p className={styles.eyebrow}>Complejos Lumiere</p>
        <h1>Nuestros Cines</h1>
        <p>Elige tu sede favorita para ver horarios, formatos disponibles y combos.</p>
      </header>

      {ciudades.map((ciudad) => (
        <div key={ciudad} className={styles.ciudadBloque}>
          <h2>{ciudad}</h2>
          <CinesCarousel sedes={sedes.filter((s) => s.ciudad === ciudad)} />
        </div>
      ))}
    </section>
  )
}
