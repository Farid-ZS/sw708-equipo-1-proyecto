import { useState } from 'react'
import { DulceriaCard } from '../../components/DulceriaCard/DulceriaCard.tsx'
import { DulceriaCarousel } from '../../components/DulceriaCarousel/DulceriaCarousel.tsx'
import { useCarrito } from '../../context/carritoContext.ts'
import { useCatalogo } from '../../context/catalogoContext.ts'
import { useSede } from '../../context/sedeContext.ts'
import type { CategoriaConfiteria } from '../../services/api.ts'
import styles from './Dulceria.module.scss'

const CATEGORIAS: Array<{ id: 'todos' | CategoriaConfiteria; texto: string }> = [
  { id: 'todos', texto: 'Todos' },
  { id: 'combos', texto: 'Combos' },
  { id: 'canchita', texto: 'Canchita' },
  { id: 'bebidas', texto: 'Bebidas' },
  { id: 'snacks', texto: 'Dulces y Snacks' },
]

const SECCIONES_CARRUSEL: Array<{ id: CategoriaConfiteria; titulo: string }> = [
  { id: 'combos', titulo: 'Combos' },
  { id: 'canchita', titulo: 'Canchita' },
  { id: 'bebidas', titulo: 'Bebidas' },
  { id: 'snacks', titulo: 'Dulces y Snacks' },
]

export default function Dulceria() {
  const { productos } = useCatalogo()
  const { sede, cambiarSede } = useSede()
  const { totalItems, totalPrecio, abrirCarrito } = useCarrito()

  const [categoria, setCategoria] = useState<'todos' | CategoriaConfiteria>('todos')
  const [busqueda, setBusqueda] = useState('')

  const filtroTexto = busqueda.trim().toLowerCase()
  const mostrarPorCarruseles = categoria === 'todos' && !filtroTexto
  const visibles = productos.filter(
    (p) =>
      (categoria === 'todos' || p.categoria === categoria) &&
      (!filtroTexto ||
        p.nombre.toLowerCase().includes(filtroTexto) ||
        p.descripcion.toLowerCase().includes(filtroTexto))
  )

  return (
    <section className={styles.pagina}>
      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>Confitería artesanal</p>
          <h1>Dulcería Lumiere</h1>
          <p className={styles.sub}>
            Pide tus combos en línea y recógelos sin colas en{' '}
            <button type="button" className={styles.sedeBtn} onClick={cambiarSede}>
              {sede ? sede.nombre : 'el cine que elijas'}
            </button>
            .
          </p>
        </div>

        <button type="button" className={styles.btnBolsaHero} onClick={abrirCarrito}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M6 8h12l-1 12H7L6 8Z" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
          <span>{totalItems > 0 ? `Tu pedido (${totalItems}) · S/ ${totalPrecio.toFixed(2)}` : 'Ver tu pedido'}</span>
        </button>
      </header>

      <div className={styles.barra}>
        <div className={styles.tabs} role="tablist" aria-label="Categorías de dulcería">
          {CATEGORIAS.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={categoria === c.id}
              className={categoria === c.id ? styles.tabActiva : styles.tab}
              onClick={() => setCategoria(c.id)}
            >
              {c.texto}
            </button>
          ))}
        </div>
        <input
          type="search"
          className={styles.buscar}
          placeholder="Buscar combo, canchita, bebida…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar en dulcería"
        />
      </div>

      {mostrarPorCarruseles ? (
        <div className={styles.secciones}>
          {SECCIONES_CARRUSEL.map((sec) => {
            const prods = productos.filter((p) => p.categoria === sec.id)
            if (prods.length === 0) return null
            return (
              <section key={sec.id} className={styles.seccion}>
                <div className={styles.seccionTop}>
                  <h2>{sec.titulo}</h2>
                  <button
                    type="button"
                    className={styles.verTodo}
                    onClick={() => setCategoria(sec.id)}
                  >
                    Ver todos
                  </button>
                </div>
                <DulceriaCarousel productos={prods} />
              </section>
            )
          })}
        </div>
      ) : visibles.length > 0 ? (
        <div className={styles.grid}>
          {visibles.map((prod) => (
            <DulceriaCard key={prod.id} producto={prod} />
          ))}
        </div>
      ) : (
        <p className={styles.sinResultados}>No encontramos productos con “{busqueda}”.</p>
      )}

      {totalItems > 0 && (
        <button type="button" className={styles.flotante} onClick={abrirCarrito}>
          <span className={styles.flotanteBadge}>{totalItems}</span>
          <span>Ver tu pedido</span>
          <strong>S/ {totalPrecio.toFixed(2)}</strong>
        </button>
      )}
    </section>
  )
}
